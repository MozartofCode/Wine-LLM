"""The reviews are the critics' own words: only one short line of each may leave the API."""
import pytest

import app as api
import games.blind as blind
from rag.excerpt import MAX_CHARS, excerpt

NOTE = (
    "From a family estate with a long history in the hills above the river, this is a wine to know. "
    "Ripe blackberry, plum and violet aromas lead to firm tannins, fresh acidity and a long, spicy, full finish of cocoa and smoke. "
    "It was aged for a year and a half in large old casks. Drink it with a slow roast."
)
WINE = {"id": 7, "title": "Test 2012 Syrah", "variety": "Syrah", "country": "France", "price": 20, "points": 90, "description": NOTE}


def test_the_line_is_short_and_about_taste():
    line = excerpt(NOTE)
    assert line.startswith("Ripe blackberry, plum") and line.endswith("…")
    assert len(line) <= MAX_CHARS + 1 and line == excerpt(NOTE)


@pytest.mark.parametrize("note", [NOTE, "Firm tannins and plum.", "Tannins.", "x" * 400, "Cherry. " * 40])
def test_never_more_than_half_of_a_note(note):
    assert len(excerpt(note).rstrip("…")) <= len(note) / 2


def test_a_missing_note_is_fine():
    assert excerpt(None) == excerpt("") == ""


@pytest.mark.parametrize(
    "method,path,body",
    [
        ("get", "/api/wines", None),
        ("get", "/api/wines/7", None),
        ("get", "/api/wines/batch?ids=7", None),
        ("get", "/api/wines/of-the-day", None),
        ("get", "/api/play/random-wines", None),
        ("get", "/api/play/grape-match", None),
        ("get", "/api/practice/note?grape=Syrah", None),
        ("get", "/api/daily/blind", None),
        ("post", "/api/chat", {"messages": [{"role": "user", "content": "a red"}]}),
        ("post", "/api/simulate", {"description": "a deep red wine with firm tannins"}),
    ],
)
def test_no_answer_holds_a_full_review(monkeypatch, method, path, body):
    api.limiter.reset()
    for name, result in {
        "list_wines": {"wines": [WINE], "total": 1},
        "get_wine": WINE,
        "get_similar_wines": [WINE],
        "get_wines_by_ids": [WINE],
        "get_wine_of_the_day": WINE,
        "get_random_wines": [WINE],
        "search_wines": [WINE],
        "answer": {"text": "ok", "wines": [WINE]},
        "get_daily_blind": blind._public_puzzle(WINE),
    }.items():
        monkeypatch.setattr(api, name, lambda *a, _result=result, **k: _result)
    monkeypatch.setattr(blind, "_grape_pool", lambda variety: [WINE])
    response = getattr(api.app.test_client(), method)(path, **({"json": body} if body else {}))
    assert response.status_code == 200
    text = response.get_data(as_text=True)
    assert "firm tannins" in text
    assert "family estate" not in text and "large old casks" not in text and "cocoa" not in text
