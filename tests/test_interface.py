"""Tests des fonctions utilisées par l'interface web (sans modèle) : python -m pytest tests"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from api import Cache, Limiteur  # noqa: E402
from generate import libelle, lien_eurlex  # noqa: E402


def test_libelles_lisibles():
    assert libelle("article-5") == "Art. 5"
    assert libelle("article-5-par-1") == "Art. 5 §1"
    assert libelle("article-3-point-4") == "Art. 3, 4)"
    assert libelle("article-3-point-4", "en") == "Art. 3(4)"
    assert libelle("considerant-13") == "Considérant 13"
    assert libelle("considerant-13", "en") == "Recital 13"
    assert libelle("annexe-III", "en") == "Annex III"


def test_liens_eurlex_ancres_sur_le_bon_element():
    assert lien_eurlex({"type": "paragraphe", "numero": "5.1"}).endswith("#art_5")
    assert lien_eurlex({"type": "considerant", "numero": "13"}).endswith("#rct_13")
    assert lien_eurlex({"type": "annexe", "numero": "III"}, "en").endswith("/EN/TXT/HTML/?uri=CELEX:32024R1689#anx_III")


def test_limiteur_bloque_au_dela_de_la_limite_par_visiteur():
    l = Limiteur(2)
    assert l.verifier("a") == 0 and l.verifier("a") == 0
    assert l.verifier("a") > 0          # 3e question dans l'heure : refusée
    assert l.verifier("b") == 0         # un autre visiteur n'est pas concerné
    assert Limiteur(0).verifier("a") == 0  # 0 = pas de limite


def test_cache_normalise_la_question_et_oublie_les_plus_anciennes():
    c = Cache(taille=2)
    assert Cache.cle("  Quelles  amendes ? ", "fr", 6) == Cache.cle("quelles amendes ?", "fr", 6)
    c.ecrire("a", 1); c.ecrire("b", 2); c.lire("a"); c.ecrire("c", 3)
    assert c.lire("b") is None and c.lire("a") == 1 and c.lire("c") == 3
