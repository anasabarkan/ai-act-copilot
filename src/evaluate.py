"""
Évaluation de la recherche : Hit Rate@k et MRR sur le jeu de questions,
pour chaque méthode (dense, BM25, hybride, hybride + reranking).
Usage : python src/evaluate.py [méthode ...]
"""
import json
import sys
from pathlib import Path

from retrieval import METHODES, Retriever

ROOT = Path(__file__).resolve().parent.parent
EVAL_PATH = ROOT / "data" / "eval" / "questions.jsonl"
RESULTATS_PATH = ROOT / "data" / "eval" / "resultats_recherche.json"
K = 5


def charger_questions(path=EVAL_PATH):
    with path.open(encoding="utf-8") as f:
        questions = [json.loads(ligne) for ligne in f if ligne.strip()]
    for q in questions:
        if isinstance(q["attendu"], str):
            q["attendu"] = [q["attendu"]]
    return questions


def est_correct(chunk, attendus):
    """Correct si le chunk est attendu, ou si son parent est attendu."""
    return chunk["id"] in attendus or chunk.get("parent") in attendus


def evaluer(retriever, questions, methode, verbose=True):
    hits, somme_rr, details = 0, 0.0, []
    for q in questions:
        resultats = retriever.rechercher(q["question"], k=K, methode=methode)
        # Le rang de la première bonne réponse, ou None si elle n'est pas dans le top K
        rang = next((i for i, c in enumerate(resultats, start=1)
                     if est_correct(c, q["attendu"])), None)
        if rang:
            hits += 1
            somme_rr += 1 / rang
        details.append({"question": q["question"], "attendu": q["attendu"], "rang": rang,
                        "top": [c["id"] for c in resultats]})
        if verbose:
            statut = "✅" if rang else "❌"
            print(f"  {statut} rang={str(rang or '-'):>2}  {','.join(q['attendu']):22s} "
                  f"{q['question'][:55]}")
    n = len(questions)
    return {"hit_rate": hits / n, "mrr": somme_rr / n, "details": details}


if __name__ == "__main__":
    methodes = sys.argv[1:] or list(METHODES)
    questions = charger_questions()
    retriever = Retriever()

    tableau = {}
    for m in methodes:
        print(f"\n=== {m}")
        tableau[m] = evaluer(retriever, questions, m)
    retriever.fermer()

    print(f"\n{len(questions)} questions, k = {K}\n")
    print(f"{'Méthode':18s} {'Hit Rate@5':>10s} {'MRR':>6s}")
    for m, r in tableau.items():
        print(f"{m:18s} {r['hit_rate']:10.2f} {r['mrr']:6.2f}")

    with RESULTATS_PATH.open("w", encoding="utf-8") as f:
        json.dump(tableau, f, ensure_ascii=False, indent=2)
    print(f"\nDétails enregistrés dans {RESULTATS_PATH}")
