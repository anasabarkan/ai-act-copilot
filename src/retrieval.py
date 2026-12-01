"""
Recherche : dense (e5 + Qdrant), lexicale (BM25), hybride (fusion RRF) et reranking.
Utilisé par search.py, evaluate.py, generate.py et l'API.
"""
import json
import math
import os
import re
import unicodedata
from collections import Counter
from pathlib import Path

from qdrant_client import QdrantClient
from sentence_transformers import CrossEncoder, SentenceTransformer

ROOT = Path(__file__).resolve().parent.parent
CHUNKS_PATH = ROOT / "data" / "processed" / "chunks.jsonl"
QDRANT_PATH = ROOT / "data" / "qdrant"
COLLECTION = "ai_act"
MODELE = "intfloat/multilingual-e5-small"
RERANKER = os.environ.get("RERANKER", "cross-encoder/mmarco-mMiniLMv2-L12-H384-v1")

METHODES = ("dense", "bm25", "hybride", "hybride+rerank")

# Mots trop fréquents pour aider BM25
STOPWORDS = set("""
a au aux avec ce ces cet cette d dans de des du elle en est et etre il ils
je l la le les leur leurs lui ma mais me mes mon ne nos notre nous on ou par
pas pour qu que qui sa se ses son sont sur ta te tes ton tu un une vos votre
vous y doit doivent peut peuvent quel quelle quelles quels quoi comment
est-ce si sous entre dont faut c s n j m t
""".split())


def charger_chunks(path=CHUNKS_PATH):
    with path.open(encoding="utf-8") as f:
        return [json.loads(ligne) for ligne in f]


def tokeniser(texte):
    """Minuscules, sans accents, sans mots vides, pluriels simples retirés."""
    texte = unicodedata.normalize("NFD", texte.lower())
    texte = "".join(ch for ch in texte if unicodedata.category(ch) != "Mn")
    mots = re.findall(r"[a-z0-9]+", texte)
    tokens = []
    for m in mots:
        if m in STOPWORDS:
            continue
        if len(m) > 3 and m[-1] in "sx":
            m = m[:-1]
        tokens.append(m)
    return tokens


class BM25:
    """BM25 Okapi, sans dépendance externe."""

    def __init__(self, documents, k1=1.5, b=0.75):
        self.k1, self.b = k1, b
        self.docs = [Counter(tokeniser(d)) for d in documents]
        self.longueurs = [sum(d.values()) for d in self.docs]
        self.moyenne = sum(self.longueurs) / len(self.docs)
        df = Counter(t for d in self.docs for t in d)
        n = len(self.docs)
        self.idf = {t: math.log(1 + (n - f + 0.5) / (f + 0.5)) for t, f in df.items()}

    def scores(self, requete):
        termes = tokeniser(requete)
        resultats = []
        for doc, longueur in zip(self.docs, self.longueurs):
            s = 0.0
            for t in termes:
                tf = doc.get(t, 0)
                if tf:
                    norm = self.k1 * (1 - self.b + self.b * longueur / self.moyenne)
                    s += self.idf.get(t, 0) * tf * (self.k1 + 1) / (tf + norm)
            resultats.append(s)
        return resultats


def fusion_rrf(classements, k=60):
    """Reciprocal Rank Fusion : score = somme de 1 / (k + rang) sur chaque classement."""
    scores = Counter()
    for classement in classements:
        for rang, idx in enumerate(classement, start=1):
            scores[idx] += 1 / (k + rang)
    return [idx for idx, _ in scores.most_common()]


class Retriever:
    def __init__(self, reranker=RERANKER):
        self.chunks = charger_chunks()
        self.index_par_id = {c["id"]: i for i, c in enumerate(self.chunks)}
        self.modele = SentenceTransformer(MODELE)
        self.client = QdrantClient(path=str(QDRANT_PATH))
        self.bm25 = BM25([c["texte"] for c in self.chunks])
        self.nom_reranker = reranker
        self._reranker = None

    @property
    def reranker(self):
        # Chargé seulement si on l'utilise
        if self._reranker is None:
            self._reranker = CrossEncoder(self.nom_reranker, max_length=512)
        return self._reranker

    def dense(self, question, n):
        q = self.modele.encode("query: " + question, normalize_embeddings=True)
        points = self.client.query_points(COLLECTION, query=q.tolist(), limit=n).points
        return [self.index_par_id[p.payload["id"]] for p in points]

    def lexicale(self, question, n):
        scores = self.bm25.scores(question)
        return sorted(range(len(scores)), key=scores.__getitem__, reverse=True)[:n]

    def hybride(self, question, n):
        return fusion_rrf([self.dense(question, n), self.lexicale(question, n)])[:n]

    def reranker_candidats(self, question, candidats):
        paires = [(question, self.chunks[i]["texte"]) for i in candidats]
        scores = self.reranker.predict(paires, batch_size=16)
        ordre = sorted(zip(candidats, scores), key=lambda x: x[1], reverse=True)
        return [i for i, _ in ordre]

    def rechercher(self, question, k=5, methode="hybride+rerank", candidats=30):
        """Renvoie les k meilleurs chunks (dictionnaires) pour la question."""
        if methode == "dense":
            idx = self.dense(question, k)
        elif methode == "bm25":
            idx = self.lexicale(question, k)
        elif methode == "hybride":
            idx = self.hybride(question, k)
        elif methode == "hybride+rerank":
            idx = self.reranker_candidats(question, self.hybride(question, candidats))[:k]
        else:
            raise ValueError(f"Méthode inconnue : {methode}")
        return [self.chunks[i] for i in idx]

    def parent(self, chunk):
        """L'article parent d'un paragraphe ou d'une définition (ou le chunk lui-même)."""
        pid = chunk.get("parent")
        return self.chunks[self.index_par_id[pid]] if pid else chunk

    def fermer(self):
        self.client.close()
