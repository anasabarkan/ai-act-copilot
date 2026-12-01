"""
Évaluation des réponses générées (et pas seulement de la recherche).

Pour chaque question du jeu d'évaluation :
- Citation correcte (règle, sans LLM) : la réponse cite-t-elle l'article attendu
  (ou un de ses paragraphes / définitions) ?
- Citations inventées (règle) : identifiants cités qui ne font pas partie des sources.
- Fidélité et pertinence (LLM juge) : chaque affirmation est-elle appuyée par les
  sources fournies ? La réponse répond-elle à la question ? Notes de 1 à 5.

Usage : python src/evaluate_answers.py [nombre_de_questions]
Nécessite ANTHROPIC_API_KEY. Coût : 2 appels à Claude par question.
"""
import json
import sys
from pathlib import Path

import anthropic
from pydantic import BaseModel, Field

from evaluate import charger_questions
from generate import Copilot, formater_sources

ROOT = Path(__file__).resolve().parent.parent
RESULTATS_PATH = ROOT / "data" / "eval" / "resultats_reponses.json"
MODELE_JUGE = "claude-sonnet-5-5"

CONSIGNE_JUGE = """Tu évalues la réponse d'un assistant sur le règlement européen sur l'IA.
L'assistant ne devait utiliser QUE les sources fournies.

Note de 1 à 5 :
- fidelite : 5 = chaque affirmation est appuyée par les sources ; 1 = affirmations \
inventées ou contredites par les sources. Une réponse qui dit honnêtement que les \
sources ne suffisent pas est fidèle.
- pertinence : 5 = répond directement et complètement à la question ; 1 = hors sujet.
Liste les affirmations non appuyées par les sources, s'il y en a."""


class Jugement(BaseModel):
    fidelite: int = Field(ge=1, le=5)
    pertinence: int = Field(ge=1, le=5)
    affirmations_non_appuyees: list[str]
    justification: str


def cite_attendu(resultat, attendus):
    return any(c["id"] in attendus or c["parent"] in attendus for c in resultat["citations"])


def juger(client, resultat):
    contenu = (f"{formater_sources(resultat['sources'])}\n\n"
               f"<question>{resultat['question']}</question>\n\n"
               f"<reponse>{resultat['reponse']}</reponse>")
    message = client.messages.parse(
        model=MODELE_JUGE,
        max_tokens=4000,
        output_config={"effort": "low"},
        system=CONSIGNE_JUGE,
        messages=[{"role": "user", "content": contenu}],
        output_format=Jugement,
    )
    return message.parsed_output


if __name__ == "__main__":
    questions = charger_questions()
    if len(sys.argv) > 1:
        questions = questions[:int(sys.argv[1])]

    client = anthropic.Anthropic()
    copilot = Copilot(client=client)
    lignes = []
    for q in questions:
        r = copilot.repondre(q["question"])
        j = juger(client, r)
        ok = cite_attendu(r, q["attendu"])
        lignes.append({**r, "attendu": q["attendu"], "cite_attendu": ok,
                       "jugement": j.model_dump()})
        print(f"{'✅' if ok else '❌'} fid={j.fidelite} pert={j.pertinence} "
              f"inventées={len(r['citations_invalides'])}  {q['question'][:60]}")
    copilot.retriever.fermer()

    n = len(lignes)
    resume = {
        "questions": n,
        "citation_correcte": sum(l["cite_attendu"] for l in lignes) / n,
        "reponses_avec_citation_inventee": sum(bool(l["citations_invalides"]) for l in lignes) / n,
        "fidelite_moyenne": sum(l["jugement"]["fidelite"] for l in lignes) / n,
        "pertinence_moyenne": sum(l["jugement"]["pertinence"] for l in lignes) / n,
    }
    print("\n" + json.dumps(resume, ensure_ascii=False, indent=2))
    with RESULTATS_PATH.open("w", encoding="utf-8") as f:
        json.dump({"resume": resume, "details": lignes}, f, ensure_ascii=False, indent=2)
