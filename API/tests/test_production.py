"""What changes once the API is public: who counts as one visitor, and slow services."""
import pytest

import app as api
from places import nominatim, overpass


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(api, "get_wine", lambda _id: {"id": 1})
    monkeypatch.setattr(api, "get_similar_wines", lambda _id: [])
    monkeypatch.setenv("NEAR_ME", "1")
    api.limiter.reset()
    return api.app.test_client()


def codes(client, times, headers=None):
    return {client.get("/api/wines/1", headers=headers).status_code for _ in range(times)}


def test_the_website_gets_more_room_than_one_visitor(client, monkeypatch):
    monkeypatch.setenv("SITE_KEY", "secret")
    assert codes(client, 121) == {200, 429}
    assert codes(client, 121, {"X-Site-Key": "secret"}) == {200}


@pytest.mark.parametrize("key, sent", [("secret", "wrong"), ("secret", "caf\u00e9"), ("", "")])
def test_a_wrong_or_missing_key_changes_nothing(client, monkeypatch, key, sent):
    monkeypatch.setenv("SITE_KEY", key)
    assert codes(client, 121, {"X-Site-Key": sent}) == {200, 429}


def test_site_key_does_not_lift_the_chat_limit(client, monkeypatch):
    monkeypatch.setenv("SITE_KEY", "secret")
    monkeypatch.setattr(api, "answer", lambda *_: {"text": "", "wines": []})
    body = {"messages": [{"role": "user", "content": "hi"}]}
    sent = [client.post("/api/chat", json=body, headers={"X-Site-Key": "secret"}).status_code for _ in range(11)]
    assert sent[-1] == 429


def test_health_shows_the_callers_address(client):
    reply = client.get("/api/health", environ_base={"REMOTE_ADDR": "10.1.2.3"})
    assert reply.json == {"ok": True, "your_address": "10.1.2.3"}


def test_map_searches_cannot_take_every_thread(client, monkeypatch):
    monkeypatch.setattr(overpass, "_cache_get", lambda _key: None)
    monkeypatch.setattr(overpass, "_cache_set", lambda *_: None)
    monkeypatch.setattr(overpass, "_fetch", lambda *_: [])
    for _ in range(3):
        overpass._slots.acquire()
    try:
        assert client.get("/api/places?lat=1&lng=1").status_code == 503
    finally:
        for _ in range(3):
            overpass._slots.release()
    assert client.get("/api/places?lat=1&lng=1").status_code == 200


def test_address_search_gives_up_instead_of_queueing(client, monkeypatch):
    class Busy:
        def acquire(self, timeout):
            return False

    monkeypatch.setattr(nominatim, "_lock", Busy())
    assert client.get("/api/geocode?q=nowhere-yet").status_code == 503


@pytest.mark.parametrize("path", ["/api/simulate", "/api/communities", "/api/chat"])
@pytest.mark.parametrize("body", ["[1]", "not json", ""])
def test_malformed_bodies_are_refused_politely(client, path, body):
    assert client.post(path, data=body, content_type="application/json").status_code == 400


def test_a_strange_page_number_shows_the_first_page(client, monkeypatch):
    monkeypatch.setattr(api, "list_wines", lambda **asked: {"page": asked["page"]})
    assert client.get("/api/wines?page=abc").json == {"page": 1}
