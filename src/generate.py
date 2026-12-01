"""
Génération : question -> recherche -> réponse de Claude avec citations des articles.
Usage : python src/generate.py Quelles pratiques d'IA sont interdites ?
Nécessite la variable d'environnement ANTHROPIC_API_KEY.
"""
import re
import sys
from html import escape

import anthropic

from retrieval import Retriever

MODELE_LLM = "claude-opus-5-5"
K = 6

SYSTEME = """Tu es un assistant spécialisé dans le règlement européen sur l'intelligence \
artificielle (Règlement (UE) 2024/1689, « AI Act »).

Réponds en français, uniquement à partir des extraits fournis dans <sources>. \
Chaque extrait a un identifiant (par exemple article-5-par-1).

Règles :
- Après chaque affirmation, cite l'extrait qui la justifie entre crochets avec son \
identifiant exact, par exemple [article-5-par-1]. N'invente jamais d'identifiant.
- Si les extraits ne permettent pas de répondre, dis-le clairement au lieu de deviner.
- Réponse courte et structurée : d'abord la réponse directe, puis les précisions utiles.
- Tu n'es pas avocat : ne donne pas de conseil juridique personnalisé."""

CITATION = re.compile(r"\[([a-zA-Z0-9\-]+)\]")


def formater_sources(chunks):
    blocs = []
    for c in chunks:
        blocs.append(f'<source id="{c["id"]}" titre="{escape(c["titre"])}">\n'
                     f'{c["texte"]}\n</source>')
    return "<sources>\n" + "\n".join(blocs) + "\n</sources>"


class Copilot:
    def __init__(self, retriever=None, client=None, methode="hybride+rerank"):
        self.retriever = retriever or Retriever()
        self.client = client or anthropic.Anthropic()
        self.methode = methode

    def repondre(self, question, k=K):
        chunks = self.retriever.rechercher(question, k=k, methode=self.methode)
        message = self.client.beta.messages.create(
            model=MODELE_LLM,
            max_tokens=16000,
            output_config={"effort": "medium"},
            # Si le modèle refuse pour une raison de sécurité, l'API relance sur un autre modèle
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            system=SYSTEME,
            messages=[{
                "role": "user",
                "content": f"{formater_sources(chunks)}\n\nQuestion : {question}",
            }],
        )
        if message.stop_reason == "refusal":
            texte = "Je ne peux pas répondre à cette question."
        else:
            texte = "".join(b.text for b in message.content if b.type == "text")

        # Les citations doivent toutes pointer vers un extrait fourni
        fournis = {c["id"]: c for c in chunks}
        cites = list(dict.fromkeys(CITATION.findall(texte)))
        return {
            "question": question,
            "reponse": texte,
            "citations": [
                {"id": i, "titre": fournis[i]["titre"], "parent": fournis[i].get("parent")}
                for i in cites if i in fournis
            ],
            "citations_invalides": [i for i in cites if i not in fournis],
            "sources": [{"id": c["id"], "titre": c["titre"], "texte": c["texte"]}
                        for c in chunks],
            "modele": message.model,
        }


if __name__ == "__main__":
    question = " ".join(sys.argv[1:]) or "Quelles pratiques d'IA sont interdites ?"
    copilot = Copilot()
    r = copilot.repondre(question)
    print(r["reponse"])
    print("\nSources citées :")
    for c in r["citations"]:
        print(f"  - {c['id']} : {c['titre']}")
    if r["citations_invalides"]:
        print("⚠️ Citations inventées :", r["citations_invalides"])
    copilot.retriever.fermer()
