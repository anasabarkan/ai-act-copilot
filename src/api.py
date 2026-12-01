"""
API FastAPI + page de démonstration.
Lancement : uvicorn api:app --app-dir src --port 8000   puis http://localhost:8000
"""
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from retrieval import METHODES, Retriever

STATIC = Path(__file__).resolve().parent / "static"
etat = {}


@asynccontextmanager
async def cycle_de_vie(app):
    # Les modèles sont chargés une seule fois, au démarrage
    etat["retriever"] = Retriever()
    yield
    etat["retriever"].fermer()


app = FastAPI(title="AI Act Copilot", version="0.1.0", lifespan=cycle_de_vie)


class Requete(BaseModel):
    question: str = Field(min_length=3, max_length=500)
    k: int = Field(default=6, ge=1, le=10)
    methode: str = "hybride+rerank"


@app.get("/", include_in_schema=False)
def accueil():
    return FileResponse(STATIC / "index.html")


@app.get("/sante")
def sante():
    return {"statut": "ok", "chunks": len(etat["retriever"].chunks),
            "generation": bool(os.environ.get("ANTHROPIC_API_KEY"))}


@app.post("/recherche")
def recherche(req: Requete):
    if req.methode not in METHODES:
        raise HTTPException(422, f"Méthode inconnue, choisir parmi {METHODES}")
    chunks = etat["retriever"].rechercher(req.question, req.k, req.methode)
    return {"question": req.question,
            "resultats": [{"id": c["id"], "titre": c["titre"], "texte": c["texte"]}
                          for c in chunks]}


@app.post("/question")
def question(req: Requete):
    if not os.environ.get("ANTHROPIC_API_KEY"):
        raise HTTPException(503, "ANTHROPIC_API_KEY n'est pas définie : génération indisponible.")
    from generate import Copilot  # importé ici pour que /recherche marche sans le SDK configuré
    if "copilot" not in etat:
        etat["copilot"] = Copilot(retriever=etat["retriever"])
    etat["copilot"].methode = req.methode
    return etat["copilot"].repondre(req.question, k=req.k)
