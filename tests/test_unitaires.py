"""Tests rapides, sans modèle ni base vectorielle : python -m pytest tests"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from evaluate import est_correct  # noqa: E402
from generate import CITATION, formater_sources  # noqa: E402
from retrieval import BM25, fusion_rrf, tokeniser  # noqa: E402


def test_tokeniser_retire_accents_mots_vides_et_pluriels():
    assert tokeniser("Quelles sont les amendes prévues ?") == ["amende", "prevue"]


def test_bm25_classe_le_document_qui_contient_les_termes():
    docs = ["Les amendes administratives et sanctions", "La gouvernance des données",
            "Le bac à sable réglementaire"]
    scores = BM25(docs).scores("Quelles amendes ?")
    assert scores.index(max(scores)) == 0
    assert scores[1] == scores[2] == 0


def test_fusion_rrf_favorise_les_documents_presents_dans_les_deux_classements():
    # 2 est 2e dans les deux classements ; 1 et 4 ne sont 1ers que dans un seul
    assert fusion_rrf([[1, 2, 3], [4, 2, 5]])[0] == 2


def test_est_correct_accepte_un_enfant_de_l_article_attendu():
    assert est_correct({"id": "article-5-par-1", "parent": "article-5"}, ["article-5"])
    assert not est_correct({"id": "article-6"}, ["article-5"])


def test_citations_extraites_de_la_reponse():
    texte = "Interdit [article-5-par-1], voir aussi [article-3-point-4] et [annexe-III]."
    assert CITATION.findall(texte) == ["article-5-par-1", "article-3-point-4", "annexe-III"]


class FauxRetriever:
    def rechercher(self, question, k, methode):
        return [{"id": "article-5-par-1", "type": "paragraphe", "numero": "5.1",
                 "titre": "Pratiques interdites", "texte": "...", "parent": "article-5"}]


class FauxClient:
    """Imite client.beta.messages.create et garde la requête envoyée."""
    def __init__(self, texte):
        from types import SimpleNamespace as N
        self.requete = None
        reponse = N(stop_reason="end_turn", model="claude-opus-5-5",
                    content=[N(type="thinking", thinking=""), N(type="text", text=texte)])

        def create(**kwargs):
            self.requete = kwargs
            return reponse
        self.beta = N(messages=N(create=create))


def test_copilot_separe_citations_valides_et_inventees():
    from generate import Copilot
    client = FauxClient("Interdit [article-5-par-1], amende [article-99].")
    r = Copilot(retriever=FauxRetriever(), client=client).repondre("Pratiques interdites ?")
    assert [c["id"] for c in r["citations"]] == ["article-5-par-1"]
    assert r["citations"][0]["parent"] == "article-5"
    assert r["citations_invalides"] == ["article-99"]
    assert '<source id="article-5-par-1"' in client.requete["messages"][0]["content"]
    assert client.requete["model"] == "claude-opus-5-5"


def test_sources_echappent_le_titre():
    s = formater_sources([{"id": "a", "titre": 'x "y"', "texte": "t"}])
    assert 'titre="x &quot;y&quot;"' in s
