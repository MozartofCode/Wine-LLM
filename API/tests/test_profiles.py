"""Saved progress: only the owner's code opens it, and nothing strange gets stored."""
import pytest

import app as api
from profiles import saved

PROGRESS = {"streak": {"count": 1, "best": 1, "lastDay": "2026-12-15"}, "stamps": ["lesson:taste/aromas"]}
CODE = "maple-river-candle-stone-violet-harbor"


@pytest.fixture
def calls(monkeypatch):
    """Records what would be sent to the database; set result["value"] for its answer."""
    made, result = [], {"value": True}

    def call(name, **params):
        made.append((name, params))
        if isinstance(result["value"], Exception):
            raise result["value"]
        return result["value"]

    monkeypatch.setattr(saved, "_call", call)
    api.limiter.reset()
    return made, result


@pytest.fixture
def client():
    return api.app.test_client()


def test_codes_are_long_and_random():
    assert len(set(saved.WORDS)) == len(saved.WORDS) >= 512
    assert all(w.isascii() and w.isalpha() and w.islower() for w in saved.WORDS)
    codes = {saved.new_code() for _ in range(200)}
    assert len(codes) == 200 and all(len(c.split("-")) == 6 for c in codes)


def test_the_code_itself_is_never_stored(calls, client):
    reply = client.post("/api/profile", json={"nickname": " Sam \n", "progress": PROGRESS})
    code = reply.get_json()["code"]
    name, sent = calls[0][0]
    assert reply.status_code == 201 and name == "progress_create"
    assert sent["p_hash"] == saved.hash_code(code) and code not in str(sent) and sent["p_nickname"] == "Sam"


def test_typing_the_code_loosely_still_works():
    assert saved.hash_code("  Maple river CANDLE, stone violet  harbor ") == saved.hash_code(CODE)


@pytest.mark.parametrize("code", [None, 5, "", "maple", CODE + "-extra", ["maple"] * 6, {"$ne": 1}])
def test_bad_codes_never_reach_the_database(calls, client, code):
    for path in ("load", "delete"):
        assert client.post(f"/api/profile/{path}", json={"code": code}).status_code == 400
    assert calls[0] == []


def test_friends_names_and_unknown_parts_are_dropped(calls, client):
    client.post("/api/profile", json={"nickname": "Sam", "progress": {**PROGRESS, "night": {"guests": ["Maya"]}, "evil": 1}})
    assert calls[0][0][1]["p_progress"] == PROGRESS


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"nickname": "Sam"},
        {"nickname": "Sam", "progress": []},
        {"nickname": "   ", "progress": PROGRESS},
        {"nickname": {"a": 1}, "progress": PROGRESS},
        {"nickname": "Sam", "progress": {**PROGRESS, "stamps": ["a\x00b"]}},
        {"nickname": "Sam", "progress": {**PROGRESS, "stamps": ["\ud800"]}},
        {"nickname": "Sam", "progress": {**PROGRESS, "highScores": {"a": float("nan")}}},
        {"nickname": "Sam", "progress": {**PROGRESS, "stamps": ["x" * 700_000]}},
    ],
)
def test_unusable_progress_gets_a_clear_refusal(calls, client, body):
    reply = client.post("/api/profile", json=body)
    assert reply.status_code == 400 and reply.get_json()["error"] and calls[0] == []


def test_long_journals_fit_but_there_is_a_ceiling(calls, client):
    big = {**PROGRESS, "stamps": ["x" * 400_000]}
    assert client.post("/api/profile", json={"nickname": "Sam", "progress": big}).status_code == 201
    huge = {**PROGRESS, "stamps": ["x" * 2_000_000]}
    assert client.post("/api/profile", json={"nickname": "Sam", "progress": huge}).status_code == 413
    # The other addresses keep their small limit.
    assert client.post("/api/simulate", json={"description": "x" * 100_000}).status_code == 413


def test_save_answers(calls, client):
    body = {"code": CODE, "version": 3, "nickname": "Sam", "progress": PROGRESS}
    for value, status in (({"version": 4}, 200), ({"conflict": True, "version": 9}, 409), (None, 404)):
        calls[1]["value"] = value
        assert client.post("/api/profile/save", json=body).status_code == status
    calls[1]["value"] = None
    assert client.post("/api/profile/save", json=body).get_json()["gone"] is True
    for version in (None, "3", 0, True, 2**40):
        assert client.post("/api/profile/save", json={**body, "version": version}).status_code == 400


def test_a_failure_never_logs_the_code_or_the_notes(calls, client, caplog):
    calls[1]["value"] = RuntimeError("database said: my secret note")
    reply = client.post("/api/profile/save", json={"code": CODE, "version": 1, "nickname": "Sam", "progress": PROGRESS})
    assert reply.status_code == 500 and "secret" not in caplog.text + reply.get_data(as_text=True)
    assert "maple" not in caplog.text


def test_a_full_store_says_so(calls, client):
    calls[1]["value"] = False
    assert client.post("/api/profile", json={"nickname": "Sam", "progress": PROGRESS}).status_code == 503


def test_creating_profiles_is_limited(calls, client):
    codes = [client.post("/api/profile", json={"nickname": "Sam", "progress": PROGRESS}).status_code for _ in range(11)]
    assert codes[:10] == [201] * 10 and codes[10] == 429
