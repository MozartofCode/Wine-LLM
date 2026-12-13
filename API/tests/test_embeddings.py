import httpx
import pytest
from openai import APITimeoutError, RateLimitError

import rag.embeddings as embeddings

REQUEST = httpx.Request("POST", "https://example.test")
NO_CREDIT = RateLimitError("no credit", response=httpx.Response(429, request=REQUEST), body={"code": "insufficient_quota"})


@pytest.mark.parametrize("error, pause", [(NO_CREDIT, 600), (APITimeoutError(REQUEST), 30)])
def test_a_failure_pauses_calls_then_tries_again(monkeypatch, error, pause):
    calls, now = [], [1000.0]

    def create(**_kwargs):
        calls.append(1)
        raise error

    monkeypatch.setattr(embeddings, "_paused_until", 0.0)
    monkeypatch.setattr(embeddings.time, "monotonic", lambda: now[0])
    monkeypatch.setattr(embeddings._client.embeddings, "create", create)

    def ask():
        with pytest.raises(embeddings.EmbeddingsUnavailable):
            embeddings.embed_for_request(["a question"])

    ask()
    now[0] += pause - 1
    ask()
    assert len(calls) == 1
    now[0] += 2
    ask()
    assert len(calls) == 2
