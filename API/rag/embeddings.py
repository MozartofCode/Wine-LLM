import os
import time

from openai import AuthenticationError, OpenAI, OpenAIError

EMBED_MODEL = "text-embedding-3-small"
EMBED_DIMENSIONS = 256  # must match vector(256) in db/schema.sql
MAX_RETRIES = 5
# After a failure, go straight to word search for a while instead of making every
# visitor wait for the same refusal. No credit or a bad key won't fix itself soon.
PAUSE_ACCOUNT_PROBLEM = 600
PAUSE_HICCUP = 30

_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"), timeout=20, max_retries=0)
_paused_until = 0.0


class EmbeddingsUnavailable(Exception):
    """OpenAI is down, slow, or out of credit."""


def embed_for_request(texts: list[str]) -> list[list[float]]:
    """For live requests: one try, because a visitor is waiting and there is a fallback."""
    global _paused_until
    if time.monotonic() < _paused_until:
        raise EmbeddingsUnavailable("paused after a recent failure")
    try:
        response = _client.embeddings.create(model=EMBED_MODEL, input=texts, dimensions=EMBED_DIMENSIONS, timeout=5)
        return [item.embedding for item in response.data]
    except OpenAIError as exc:
        account_problem = isinstance(exc, AuthenticationError) or getattr(exc, "code", None) == "insufficient_quota"
        _paused_until = time.monotonic() + (PAUSE_ACCOUNT_PROBLEM if account_problem else PAUSE_HICCUP)
        raise EmbeddingsUnavailable(str(exc)) from exc


def embed_texts(texts: list[str]) -> list[list[float]]:
    """For ingestion: keep trying."""
    for attempt in range(MAX_RETRIES):
        try:
            response = _client.embeddings.create(
                model=EMBED_MODEL, input=texts, dimensions=EMBED_DIMENSIONS
            )
            return [item.embedding for item in response.data]
        except Exception as exc:
            if attempt == MAX_RETRIES - 1:
                raise
            wait = 2**attempt
            print(f"Embedding request failed ({exc}); retrying in {wait}s...")
            time.sleep(wait)


def build_embedding_text(record: dict) -> str:
    variety = record.get("variety") or "Wine"
    country = record.get("country") or "Unknown origin"
    province = record.get("province") or ""
    return f"{variety} from {country}, {province}. {record['title']}. {record['description']}"
