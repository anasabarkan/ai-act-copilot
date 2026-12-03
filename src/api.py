"""
API FastAPI + application web.
Lancement : uvicorn api:app --app-dir src --port 8000   puis http://localhost:8000

Variables d'environnement :
  ANTHROPIC_API_KEY      active la génération de réponses (sinon : recherche seule)
  MODELE_LLM             modèle Claude (défaut : claude-opus-5-5)
  LIMITE_PAR_HEURE       questions par visiteur et par heure (défaut : 10, 0 = illimité)
"""
import json
import os
import re
import threading
import time
from collections import OrderedDict, defaultdict, deque
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from generate import K, decrire_source, libelle, lien_eurlex
from retrieval import METHODES, ROOT, Retriever

STATIC = Path(__file__).resolve().parent / "static"
EVAL = ROOT / "data" / "eval"
AVIS_PATH = ROOT / "data" / "feedback" / "avis.jsonl"
LIMITE = int(os.environ.get("LIMITE_PAR_HEURE", "10"))

etat = {}
verrou_recherche = threading.Lock()


@asynccontextmanager
async def cycle_de_vie(app):
    # Les modèles sont chargés une seule fois, au démarrage
    etat["retriever"] = Retriever()
    yield
    etat["retriever"].fermer()


app = FastAPI(title="AI Act Copilot", version="0.2.0", lifespan=cycle_de_vie,
              docs_url="/api/docs", openapi_url="/api/openapi.json")
app.mount("/static", StaticFiles(directory=STATIC), name="static")


@app.middleware("http")
async def revalider_statiques(request: Request, call_next):
    # Les fichiers de l'interface sont revalidés à chaque chargement (ETag) : une mise à jour est vue tout de suite
    reponse = await call_next(request)
    if request.url.path.startswith("/static/") or not request.url.path.startswith("/api/"):
        reponse.headers.setdefault("Cache-Control", "no-cache")
    return reponse


# ---------- Protection de la clé API : limite par visiteur + cache ----------

class Limiteur:
    def __init__(self, par_heure):
        self.par_heure = par_heure
        self.appels = defaultdict(deque)
        self.verrou = threading.Lock()

    def verifier(self, cle):
        """Renvoie 0 si l'appel est autorisé, sinon le nombre de secondes à attendre."""
        if self.par_heure <= 0:
            return 0
        maintenant = time.time()
        with self.verrou:
            file = self.appels[cle]
            while file and file[0] < maintenant - 3600:
                file.popleft()
            if len(file) >= self.par_heure:
                return int(file[0] + 3600 - maintenant) + 1
            file.append(maintenant)
            return 0


class Cache:
    def __init__(self, taille=256):
        self.taille, self.donnees, self.verrou = taille, OrderedDict(), threading.Lock()

    @staticmethod
    def cle(question, langue, k):
        return (re.sub(r"\s+", " ", question.strip().lower()), langue, k)

    def lire(self, cle):
        with self.verrou:
            if cle in self.donnees:
                self.donnees.move_to_end(cle)
                return self.donnees[cle]

    def ecrire(self, cle, valeur):
        with self.verrou:
            self.donnees[cle] = valeur
            if len(self.donnees) > self.taille:
                self.donnees.popitem(last=False)


limiteur = Limiteur(LIMITE)
cache = Cache()


def ip_visiteur(request: Request):
    # Derrière un proxy (Hugging Face, Render…), la vraie IP est dans X-Forwarded-For
    transmis = request.headers.get("x-forwarded-for")
    return transmis.split(",")[0].strip() if transmis else request.client.host


def generation_active():
    return bool(os.environ.get("ANTHROPIC_API_KEY"))


def copilot():
    from generate import Copilot  # importé à la demande : la recherche marche sans clé
    if "copilot" not in etat:
        etat["copilot"] = Copilot(retriever=etat["retriever"])
    return etat["copilot"]


def chercher(question, k, methode="hybride+rerank"):
    with verrou_recherche:
        return etat["retriever"].rechercher(question, k, methode)


# ---------- Modèles de requêtes ----------

class Requete(BaseModel):
    question: str = Field(min_length=3, max_length=500)
    k: int = Field(default=K, ge=1, le=10)
    langue: str = Field(default="fr", pattern="^(fr|en)$")
    methode: str = "hybride+rerank"


class Avis(BaseModel):
    question: str = Field(max_length=500)
    reponse: str = Field(max_length=20000)
    utile: bool
    commentaire: str = Field(default="", max_length=1000)
    langue: str = Field(default="fr", pattern="^(fr|en)$")


def erreur(statut, code, **extra):
    return JSONResponse({"code": code, **extra}, status_code=statut)


def controler(req: Requete, request: Request):
    """Vérifications communes avant de générer : clé présente, limite respectée."""
    if not generation_active():
        return erreur(503, "generation_indisponible")
    attente = limiteur.verifier(ip_visiteur(request))
    if attente:
        return erreur(429, "limite_atteinte", attente_s=attente, par_heure=LIMITE)
    return None


# ---------- Pages ----------

@app.get("/", include_in_schema=False)
@app.get("/conversation/{ident}", include_in_schema=False)
@app.get("/tableau-de-bord", include_in_schema=False)
@app.get("/systemes", include_in_schema=False)
@app.get("/systemes/{ident}", include_in_schema=False)
@app.get("/diagnostic", include_in_schema=False)
@app.get("/diagnostic/{ident}", include_in_schema=False)
@app.get("/obligations", include_in_schema=False)
@app.get("/parcourir", include_in_schema=False)
@app.get("/evaluation", include_in_schema=False)
@app.get("/a-propos", include_in_schema=False)
@app.get("/texte/{chunk_id}", include_in_schema=False)
def page(chunk_id: str = "", ident: str = ""):
    # Application d'une seule page : le JavaScript lit l'URL et affiche la bonne vue
    return FileResponse(STATIC / "index.html")


# ---------- API ----------

@app.get("/api/sante")
def sante():
    return {"statut": "ok", "chunks": len(etat["retriever"].chunks),
            "generation": generation_active(), "limite_par_heure": LIMITE}


@app.post("/api/recherche")
def recherche(req: Requete):
    if req.methode not in METHODES:
        raise HTTPException(422, f"Méthode inconnue, choisir parmi {METHODES}")
    chunks = chercher(req.question, req.k, req.methode)
    return {"question": req.question,
            "resultats": [decrire_source(c, req.langue) for c in chunks]}


@app.post("/api/question")
def question(req: Requete, request: Request):
    refus = controler(req, request)
    if refus:
        return refus
    cle = Cache.cle(req.question, req.langue, req.k)
    resultat = cache.lire(cle)
    if resultat is None:
        # Seule la recherche est protégée par le verrou ; les appels à Claude restent parallèles
        chunks = chercher(req.question, req.k)
        resultat = copilot().repondre(req.question, langue=req.langue, chunks=chunks)
        cache.ecrire(cle, resultat)
    return resultat


def evenement(nom, donnees):
    return f"event: {nom}\ndata: {json.dumps(donnees, ensure_ascii=False)}\n\n"


@app.post("/api/question/flux")
def question_flux(req: Requete, request: Request):
    """Server-Sent Events : étapes, sources, texte au fil de l'eau, puis résultat final."""
    refus = controler(req, request)
    if refus:
        return refus
    cle = Cache.cle(req.question, req.langue, req.k)

    def generer():
        en_cache = cache.lire(cle)
        if en_cache:
            yield evenement("sources", {"sources": en_cache["sources"]})
            yield evenement("texte", {"t": en_cache["reponse"]})
            yield evenement("fin", {**en_cache, "cache": True})
            return
        try:
            yield evenement("etape", {"etape": "recherche"})
            c = copilot()
            chunks = chercher(req.question, req.k)
            yield evenement("sources", {"sources": [decrire_source(x, req.langue) for x in chunks]})
            yield evenement("etape", {"etape": "redaction"})

            morceaux, flux = [], c.flux(req.question, chunks, req.langue)
            while True:
                try:
                    morceau = next(flux)
                except StopIteration as fin:
                    message = fin.value
                    break
                morceaux.append(morceau)
                yield evenement("texte", {"t": morceau})

            resultat = c.finaliser(req.question, "".join(morceaux), chunks, req.langue,
                                   getattr(message, "model", None),
                                   getattr(message, "stop_reason", None) == "refusal")
            cache.ecrire(cle, resultat)
            yield evenement("fin", resultat)
        except Exception as e:  # l'erreur est affichée dans la page au lieu de couper le flux
            yield evenement("erreur", {"code": "erreur_generation", "detail": type(e).__name__})

    return StreamingResponse(generer(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.get("/api/sommaire")
def sommaire(langue: str = "fr"):
    """Structure du règlement : chapitres et leurs articles, annexes, considérants."""
    chunks = etat["retriever"].chunks
    chapitres, index = [], {}
    for c in chunks:
        if c["type"] != "article":
            continue
        nom = c["chapitre"] or "—"
        if nom not in index:
            index[nom] = {"titre": nom, "articles": []}
            chapitres.append(index[nom])
        index[nom]["articles"].append({"id": c["id"], "libelle": libelle(c["id"], langue),
                                       "titre": c["titre"]})
    annexes = [{"id": c["id"], "libelle": libelle(c["id"], langue), "titre": c["titre"]}
               for c in chunks if c["type"] == "annexe"]
    considerants = [{"id": c["id"], "libelle": libelle(c["id"], langue),
                     "apercu": c["texte"][c["texte"].find(")") + 1:][:140].strip()}
                    for c in chunks if c["type"] == "considerant"]
    return {"chapitres": chapitres, "annexes": annexes, "considerants": considerants}


@app.get("/api/texte/{chunk_id}")
def texte(chunk_id: str, langue: str = "fr"):
    r = etat["retriever"]
    if chunk_id not in r.index_par_id:
        raise HTTPException(404, "Identifiant inconnu")
    c = r.chunks[r.index_par_id[chunk_id]]
    enfants = [decrire_source(x, langue) for x in r.chunks if x.get("parent") == chunk_id]
    parent = r.parent(c) if c.get("parent") else None
    return {**decrire_source(c, langue), "type": c["type"], "chapitre": c["chapitre"],
            "enfants": enfants,
            "parent_info": {"id": parent["id"], "libelle": libelle(parent["id"], langue),
                            "titre": parent["titre"]} if parent else None,
            "lien": lien_eurlex(c, langue)}


@app.get("/api/evaluation")
def evaluation():
    resume = json.loads((EVAL / "resume_recherche.json").read_text(encoding="utf-8"))
    details = json.loads((EVAL / "resultats_recherche.json").read_text(encoding="utf-8"))
    questions = details.get("hybride+rerank", {}).get("details", [])
    reponses = EVAL / "resultats_reponses.json"
    return {**resume, "par_question": questions,
            "reponses": json.loads(reponses.read_text(encoding="utf-8"))["resume"]
            if reponses.exists() else None}


@app.post("/api/avis")
def avis(a: Avis):
    AVIS_PATH.parent.mkdir(parents=True, exist_ok=True)
    ligne = {**a.model_dump(), "date": datetime.now(timezone.utc).isoformat()}
    with AVIS_PATH.open("a", encoding="utf-8") as f:
        f.write(json.dumps(ligne, ensure_ascii=False) + "\n")
    return {"statut": "merci"}
