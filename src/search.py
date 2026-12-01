"""
Recherche : une question -> les k chunks les plus pertinents.
Usage : python src/search.py [--methode dense|bm25|hybride|hybride+rerank] Quelles pratiques d'IA sont interdites ?
"""
import argparse

from retrieval import METHODES, Retriever

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("question", nargs="*")
    parser.add_argument("--methode", default="hybride+rerank", choices=METHODES)
    parser.add_argument("-k", type=int, default=5)
    args = parser.parse_args()

    question = " ".join(args.question) or "Qu'est-ce qu'un déployeur ?"
    print("Question :", question, f"({args.methode})\n")

    retriever = Retriever()
    for rang, c in enumerate(retriever.rechercher(question, args.k, args.methode), start=1):
        print(f"{rang}. {c['id']:22s} {c['titre'][:60]}")
    retriever.fermer()
