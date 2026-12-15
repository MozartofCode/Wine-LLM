"""Things a stranger might try once the API is public."""
import pytest

import app as api
from places.communities import verify_turnstile
from rag import retriever
from rag.retriever import list_wines, name_query

HOSTILE = ["'; drop table wines; --", "a') or 1=1 --", "x | !y & (z) <-> :*", "\\'; select pg_sleep(9)", "a\x00b", "%' union select"]


@pytest.fixture
def client(monkeypatch):
    api.limiter.reset()
    monkeypatch.setattr(api, "answer", lambda messages, shown: {"text": "ok", "wines": []})
    return api.app.test_client()


@pytest.fixture
def no_database(monkeypatch):
    """Any query would now crash, so an answer means nothing was asked."""
    list_wines.forget()
    monkeypatch.setattr(retriever, "get_supabase_client", lambda: None)


@pytest.mark.parametrize("typed", HOSTILE)
def test_only_letters_and_digits_reach_a_name_search(typed):
    words = name_query(typed).split(" & ")
    assert all(w.removesuffix(":*").isalnum() for w in words if w)


@pytest.mark.parametrize("typed", ["a", "a b c", "!", "é"])
def test_single_letters_cannot_search_everything(typed):
    assert name_query(typed) == ""


@pytest.mark.parametrize("value", ['x","Merlot', "Merlot),or=(id.gt.0", "merlot"])
def test_made_up_grapes_and_countries_never_reach_the_database(no_database, value):
    assert list_wines(variety=[value, value])["total"] == 0
    assert list_wines(country=[value])["total"] == 0


def test_numbers_the_database_cannot_hold(client, monkeypatch):
    monkeypatch.setattr(api, "get_wines_by_ids", lambda ids: ids)
    monkeypatch.setattr(api, "list_wines", lambda **asked: {"min": asked["price_min"], "max": asked["price_max"]})
    assert client.get("/api/wines/99999999999999999999").status_code == 404
    assert client.get("/api/wines/batch?ids=99999999999999999999,-1,7").json == {"wines": [7]}
    assert client.get("/api/wines?price_min=nan&price_max=inf").json == {"min": None, "max": None}


def test_huge_and_deeply_nested_bodies_are_refused(client):
    send = lambda data: client.post("/api/chat", data=data, content_type="application/json").status_code  # noqa: E731
    assert send("a" * 70_000) in (400, 413)
    assert send("[" * 60_000) == 400


def test_refused_questions_do_not_use_up_everyones_day(client, monkeypatch):
    monkeypatch.setenv("AI_DAILY_LIMIT", "2 per day")
    ask = lambda body, i: client.post("/api/chat", json=body, environ_base={"REMOTE_ADDR": f"10.0.0.{i}"}).status_code  # noqa: E731
    assert [ask({}, i) for i in range(5)] == [400] * 5
    good = {"messages": [{"role": "user", "content": "hi"}]}
    assert [ask(good, i) for i in range(3)] == [200, 200, 429]


def test_one_ipv6_home_is_one_visitor(client):
    body = {"messages": [{"role": "user", "content": "hi"}]}
    ask = lambda address: client.post("/api/chat", json=body, environ_base={"REMOTE_ADDR": address}).status_code  # noqa: E731
    assert [ask(f"2001:db8:1:1::{i}") for i in range(1, 12)] == [200] * 10 + [429]
    assert ask("2001:db8:1:2::1") == 200


@pytest.mark.parametrize("path", ["/api/places?lat=1&lng=1", "/api/geocode?q=rome", "/api/communities", "/api/communities/options"])
def test_near_me_does_not_exist_unless_switched_on(client, monkeypatch, path):
    monkeypatch.delenv("NEAR_ME", raising=False)
    assert client.get(path).status_code == 404
    assert client.post("/api/communities", json={"submitter_email": "a@b.c"}).status_code == 404


def test_the_form_stays_closed_without_a_human_check(monkeypatch):
    monkeypatch.delenv("TURNSTILE_SECRET", raising=False)
    assert verify_turnstile("anything", "1.2.3.4") is False


def test_wrong_kinds_of_values_in_the_form(client, monkeypatch):
    monkeypatch.setenv("NEAR_ME", "1")
    monkeypatch.setattr(api, "verify_turnstile", lambda *_: True)
    monkeypatch.setattr(api, "submit_community", lambda row: None)
    form = {"name": "a", "kind": "club", "city": "b", "url": "https://x.yz", "lat": 1, "lng": 1, "vibes": 5}
    assert client.post("/api/communities", json=form).status_code == 201
    assert client.post("/api/communities", json={**form, "lat": "nan"}).status_code == 400
    assert client.post("/api/communities", json={**form, "url": "javascript:alert(1)"}).status_code == 400


def test_protective_headers_are_on_every_answer(client):
    for path in ("/api/health", "/nowhere"):
        headers = client.get(path).headers
        assert headers["X-Content-Type-Options"] == "nosniff"
        assert "default-src 'none'" in headers["Content-Security-Policy"]


def test_only_our_own_site_may_read_answers_in_a_browser(client):
    allowed = lambda origin: client.get("/api/health", headers={"Origin": origin}).headers.get("Access-Control-Allow-Origin")  # noqa: E731
    assert allowed("http://localhost:3000") == "http://localhost:3000"
    assert allowed("https://evil.example") is None
    assert allowed("http://localhost:3000.evil.example") is None
