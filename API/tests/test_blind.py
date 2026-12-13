import games.blind as blind
from games.blind import MASK, PRACTICE_VARIETIES, GIVEAWAYS, _redact, best_practice_note


def note(text, id=1):
    return {"id": id, "description": text.ljust(160, ".")}


def test_redaction_hides_grape_place_and_winery():
    wine = {"variety": "Nebbiolo", "country": "Italy", "province": "Piedmont", "region_1": "Barolo", "region_2": None,
            "winery": "Rossi", "designation": None}
    text = _redact("Rossi's Italian Nebbiolo from Barolo has tar and roses.", wine)
    assert not any(word in text for word in ("Rossi", "Italian", "Nebbiolo", "Barolo"))
    assert "tar and roses" in text and f"{MASK} {MASK}" not in text


def test_every_practice_grape_has_giveaways():
    assert set(PRACTICE_VARIETIES) <= set(GIVEAWAYS)


def test_practice_prefers_structure_and_skips_unfair_notes():
    plain, structured = note("Cherry and plum", 1), note("Firm tannins, bright acidity, full body", 2)
    blended = note("Firm tannins, acidity, full body, rich, with some Merlot", 3)
    short = {"id": 4, "description": "Tannins."}
    assert best_practice_note([plain, structured, blended, short], "Malbec")["id"] == 2
    assert best_practice_note([blended, short], "Malbec") is None


def test_grape_match_deals_one_wine_per_grape(monkeypatch):
    monkeypatch.setattr(blind, "_grape_pool", lambda variety: [{**note("A note."), "variety": variety}])
    rounds = blind.get_grape_match_round(4)
    assert len({r["answer"] for r in rounds}) == 4


def test_random_wines_never_repeat_in_a_round(monkeypatch):
    monkeypatch.setattr(blind, "_random_pool", lambda: [{"id": i} for i in range(5)])
    assert sorted(w["id"] for w in blind.get_random_wines(12)) == [0, 1, 2, 3, 4]
