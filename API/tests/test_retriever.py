import pytest

from rag.query import Search
from rag.retriever import name_query, plan_chat_searches, rank_candidates, wine_style


def wine(id, variety="Merlot", price=20.0, province="Bordeaux", distance=0.1, title="Wine"):
    return {"id": id, "title": title, "variety": variety, "price": price, "province": province,
            "region_1": None, "region_2": None, "designation": None, "distance": distance}


@pytest.mark.parametrize(
    "title, variety, style",
    [("X 2012 Merlot", "Merlot", "red"), ("X Brut (Cava)", "Sparkling Blend", "sparkling"), ("X Rosé", "Rosé", "rose"),
     ("X 2010 Vintage", "Port", "sweet"), ("X 2014", "Grüner Veltliner", "white"), ("X 2014", "Kerner", "unknown")],
)
def test_wine_style(title, variety, style):
    assert wine_style({"title": title, "variety": variety}) == style


def test_price_is_never_relaxed():
    wines = [wine(1, price=50), wine(2, price=None), wine(3, price=20)]
    assert [w["id"] for w in rank_candidates(Search("x", price_max=20), wines, 6)] == [3]


def test_place_is_relaxed_only_when_too_few_match():
    wines = [wine(1, province="Tuscany", distance=0.1), wine(2, distance=0.2), wine(3, distance=0.3)]
    assert [w["id"] for w in rank_candidates(Search("x", place="bordeaux"), wines, 6)] == [2, 3]
    assert [w["id"] for w in rank_candidates(Search("x", place="tuscany"), wines, 6)] == [1, 2, 3]


def test_seen_wines_and_duplicates_are_dropped():
    wines = [wine(1), wine(2, distance=0.3), wine(2, distance=0.2)]
    assert [w["id"] for w in rank_candidates(Search("x"), wines, 6, frozenset({1}))] == [2]


def test_cheaper_keeps_the_request_and_lowers_the_price():
    shown = [wine(1, price=20), wine(2, price=40), wine(3, price=60)]
    [search], exclude = plan_chat_searches("Something cheaper", ["An Argentine Malbec"], shown)
    assert (search.varieties, search.country, search.price_max) == (["Malbec"], "Argentina", 20)
    assert exclude == {1, 2, 3}


def test_a_new_question_starts_fresh():
    [search], exclude = plan_chat_searches("A Riesling for curry", ["An Argentine Malbec"], [])
    assert (search.varieties, search.country, exclude) == (["Riesling"], None, frozenset())


def test_follow_up_can_change_country():
    [search], _ = plan_chat_searches("What about something from Spain?", ["A red from France under $30"], [])
    assert (search.country, search.style, search.price_max) == ("Spain", "red", 30)


def test_name_query_is_safe_and_accent_free():
    assert name_query("Château d'Yquem | !") == "chateau:* & d:* & yquem:*"
    assert name_query("!!") == ""
