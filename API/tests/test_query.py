import pytest

from rag.query import extract_price, is_follow_up, is_knowledge_question, note_words, parse_searches


def one(query):
    searches = parse_searches(query)
    assert len(searches) == 1, searches
    return searches[0]


@pytest.mark.parametrize(
    "query",
    ["What wine pairs well with fresh sushi?", "wine for mushroom risotto", "just a delicious bottle",
     "something important for my boss", "a wine for Thanksgiving turkey", "let us drink", "ordering at an Italian restaurant"],
)
def test_everyday_words_are_not_filters(query):
    s = one(query)
    assert (s.varieties, s.country, s.place) == ([], None, None)


@pytest.mark.parametrize(
    "query, country, place",
    [("a French wine", "France", None), ("Californian Chardonnay", "US", "california"), ("wine from the US", "US", None),
     ("a red from Rioja, Spain", "Spain", "rioja"), ("Rhone red", "France", "rhone"), ("Barolo for dinner", "Italy", "barolo")],
)
def test_origin(query, country, place):
    s = one(query)
    assert (s.country, s.place) == (country, place)


def test_same_grape_under_two_names():
    assert one("a Syrah for lamb").varieties == ["Syrah", "Shiraz"]


@pytest.mark.parametrize(
    "query, expected",
    [("red under $20", (None, 20)), ("merlot up to $30", (None, 30)), ("between $20 and $40", (20, 40)),
     ("budget around $20-50", (20, 50)), ("$50 or more", (50, None)), ("over $100", (100, None)),
     ("around $40", (30, 50)), ("aging for 5 to 10 years", (None, None)), ("a red for 6 people", (None, None)),
     ("the 2015 vintage", (None, None)), ("a good value red", (None, 25)),
     ("20 dollars or less", (None, 20)), ("$18 max", (None, 18)), ("sub-$25 Rioja", (None, 25)),
     ("I don't want to spend more than $50", (None, 50)), ("not over 40 bucks", (None, 40)),
     ("more than $50", (50, None)), ("I have 40 dollars", (30, 50)), ("I'm not sure, more than $50", (50, None))],
)
def test_price(query, expected):
    assert extract_price(query)[:2] == expected


@pytest.mark.parametrize(
    "query, expected",
    [
        ("Recommend an Oregon Pinot Noir and a Washington red that are good value.", [("US", "oregon", None), ("US", "washington", "red")]),
        ("Recommend a Barossa Shiraz and a Marlborough Sauvignon Blanc.", [("Australia", "barossa", None), ("New Zealand", "marlborough", None)]),
        ("Suggest an Argentine Malbec and a Chilean red for a barbecue.", [("Argentina", None, None), ("Chile", None, "red")]),
        ("Recommend a dry German Riesling and an Austrian Grüner Veltliner.", [("Germany", None, None), ("Austria", None, None)]),
        ("an Italian red for pizza and an Italian white for seafood", [("Italy", None, "red"), ("Italy", None, "white")]),
        ("Malbec or Merlot from Argentina", [("Argentina", None, None), ("Argentina", None, None)]),
    ],
)
def test_two_wines_become_two_searches(query, expected):
    assert [(s.country, s.place, s.style) for s in parse_searches(query)] == expected


def test_price_applies_to_every_search():
    assert [s.price_max for s in parse_searches("Malbec or Merlot under $20")] == [20, 20]


def test_food_is_not_a_style():
    assert one("white fish with red curry").style is None


@pytest.mark.parametrize("query", ["What is tannin?", "why is Champagne expensive?", "How long does Riesling age?"])
def test_knowledge_questions(query):
    assert is_knowledge_question(query)


@pytest.mark.parametrize("query", ["What wine pairs with salmon?", "What's a good red under $20?", "Explain Barolo, and recommend one to try."])
def test_wine_requests_are_not_knowledge_questions(query):
    assert not is_knowledge_question(query)


def test_follow_ups():
    assert is_follow_up("Show me something cheaper")
    assert not is_follow_up("What wine pairs with salmon?")


def test_note_words_drops_filler_and_places():
    assert note_words(one("What Italian wine pairs well with fresh sushi?")) == ["fresh", "sushi"]


@pytest.mark.parametrize(
    "query, avoid, varieties, style",
    [("A white wine, but not Chardonnay", {"Chardonnay"}, [], "white"),
     ("Something sparkling that isn't Champagne", {"champagne"}, [], "sparkling"),
     ("A Malbec, but not from Argentina", {"Argentina"}, ["Malbec"], None),
     ("A red but not Merlot or Malbec", {"Merlot", "Malbec"}, [], "red"),
     ("a red that isn't from the US or France", {"US", "France"}, [], "red"),
     ("I don't like red wine, what else goes with salmon?", {"style:red"}, [], None),
     ("Why not a Riesling?", set(), ["Riesling"], None),
     ("A Chardonnay with no oak", set(), ["Chardonnay"], None)],
)
def test_what_the_visitor_does_not_want(query, avoid, varieties, style):
    s = one(query)
    assert (set(s.avoid), s.varieties, s.style) == (avoid, varieties, style)


def test_everyday_words_do_not_pick_the_wine():
    assert note_words(one("We're having roast chicken on Sunday")) == ["roast", "chicken"]
