"""
Génération : question -> recherche -> réponse de Claude avec citations des articles.
Usage : python src/generate.py Quelles pratiques d'IA sont interdites ?
Nécessite la variable d'environnement ANTHROPIC_API_KEY.
"""
import os
import re
import sys
from html import escape

import anthropic

from retrieval import Retriever

MODELE_LLM = os.environ.get("MODELE_LLM", "claude-opus-5-5")
K = 6

SYSTEME = """Tu es un assistant spécialisé dans le règlement européen sur l'intelligence \
artificielle (Règlement (UE) 2024/1689, « AI Act »).

Réponds uniquement à partir des extraits fournis dans <sources>. Les extraits sont en \
français ; chaque extrait a un identifiant (par exemple article-5-par-1).

Règles :
- Après chaque affirmation, cite l'extrait qui la justifie entre crochets avec son \
identifiant exact, par exemple [article-5-par-1]. N'invente jamais d'identifiant.
- Si les extraits ne permettent pas de répondre, dis-le clairement au lieu de deviner.
- Réponse courte et structurée : d'abord la réponse directe en une ou deux phrases, \
puis les précisions utiles en liste à puces si nécessaire. Pas de titres.
- Tu n'es pas avocat : ne donne pas de conseil juridique personnalisé."""

LANGUES = {"fr": "Réponds en français.", "en": "Answer in English."}

CITATION = re.compile(r"\[([a-zA-Z0-9\-]+)\]")
EURLEX = "https://eur-lex.europa.eu/legal-content/{langue}/TXT/HTML/?uri=CELEX:32024R1689"


def libelle(chunk_id, langue="fr"):
    """Identifiant -> libellé lisible : article-5-par-1 -> « Art. 5 §1 »."""
    m = re.fullmatch(r"article-(\d+)(?:-par-(\d+)|-point-(\d+))?", chunk_id)
    if m:
        art, par, point = m.groups()
        if par:
            return f"Art. {art} §{par}"
        if point:
            return f"Art. {art}, {point})" if langue == "fr" else f"Art. {art}({point})"
        return f"Art. {art}"
    m = re.fullmatch(r"considerant-(\d+)", chunk_id)
    if m:
        return f"{'Considérant' if langue == 'fr' else 'Recital'} {m.group(1)}"
    m = re.fullmatch(r"annexe-([IVXLC]+)", chunk_id)
    if m:
        return f"{'Annexe' if langue == 'fr' else 'Annex'} {m.group(1)}"
    return chunk_id


def lien_eurlex(chunk, langue="fr"):
    """Lien vers le texte officiel, ancré sur l'article, le considérant ou l'annexe."""
    base = EURLEX.format(langue=langue.upper())
    t, n = chunk["type"], str(chunk["numero"]).split(".")[0]
    ancre = {"considerant": f"rct_{n}", "annexe": f"anx_{n}"}.get(t, f"art_{n}")
    return f"{base}#{ancre}"


def formater_sources(chunks):
    blocs = []
    for c in chunks:
        blocs.append(f'<source id="{c["id"]}" titre="{escape(c["titre"])}">\n'
                     f'{c["texte"]}\n</source>')
    return "<sources>\n" + "\n".join(blocs) + "\n</sources>"


def decrire_source(c, langue="fr"):
    return {"id": c["id"], "libelle": libelle(c["id"], langue), "titre": c["titre"],
            "texte": c["texte"], "parent": c.get("parent"), "lien": lien_eurlex(c, langue)}


class Copilot:
    def __init__(self, retriever=None, client=None, methode="hybride+rerank"):
        self.retriever = retriever or Retriever()
        self.client = client or anthropic.Anthropic()
        self.methode = methode

    def chercher(self, question, k=K):
        return self.retriever.rechercher(question, k=k, methode=self.methode)

    def _requete(self, question, chunks, langue):
        return dict(
            model=MODELE_LLM,
            max_tokens=16000,
            output_config={"effort": "medium"},
            # Si le modèle refuse pour une raison de sécurité, l'API relance sur un autre modèle
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            system=SYSTEME + "\n\n" + LANGUES.get(langue, LANGUES["fr"]),
            messages=[{
                "role": "user",
                "content": f"{formater_sources(chunks)}\n\nQuestion : {question}",
            }],
        )

    def flux(self, question, chunks, langue="fr"):
        """Génère la réponse morceau par morceau ; renvoie le message final à la fin."""
        with self.client.beta.messages.stream(**self._requete(question, chunks, langue)) as s:
            for morceau in s.text_stream:
                yield morceau
            return s.get_final_message()

    def finaliser(self, question, texte, chunks, langue="fr", modele=None, refus=False):
        if refus:
            texte = ("Je ne peux pas répondre à cette question." if langue == "fr"
                     else "I can't answer this question.")
        # Les citations doivent toutes pointer vers un extrait fourni
        fournis = {c["id"]: c for c in chunks}
        cites = list(dict.fromkeys(CITATION.findall(texte)))
        return {
            "question": question,
            "reponse": texte,
            "citations": [decrire_source(fournis[i], langue) for i in cites if i in fournis],
            "citations_invalides": [i for i in cites if i not in fournis],
            "sources": [decrire_source(c, langue) for c in chunks],
            "modele": modele,
        }

    def repondre(self, question, k=K, langue="fr", chunks=None):
        chunks = chunks if chunks is not None else self.chercher(question, k)
        message = self.client.beta.messages.create(**self._requete(question, chunks, langue))
        refus = message.stop_reason == "refusal"
        texte = "".join(b.text for b in message.content if b.type == "text")
        return self.finaliser(question, texte, chunks, langue, message.model, refus)


if __name__ == "__main__":
    question = " ".join(sys.argv[1:]) or "Quelles pratiques d'IA sont interdites ?"
    copilot = Copilot()
    r = copilot.repondre(question)
    print(r["reponse"])
    print("\nSources citées :")
    for c in r["citations"]:
        print(f"  - {c['libelle']} ({c['id']}) : {c['titre']}")
    if r["citations_invalides"]:
        print("⚠️ Citations inventées :", r["citations_invalides"])
    copilot.retriever.fermer()
