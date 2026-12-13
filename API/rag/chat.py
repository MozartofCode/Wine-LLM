"""One chat turn: validate it, find wines, write the answer."""
from __future__ import annotations

import re

from rag.generator import generate_recommendation
from rag.query import is_follow_up, is_knowledge_question, normalise, read_refinement
from rag.retriever import (
    drop_seen_places,
    find_wine_by_title,
    get_wines_by_ids,
    plan_chat_searches,
    run_searches,
)

# Everything here is paid for per token, so keep what we accept small.
MAX_MESSAGE_CHARS = 600
MAX_REPLY_CHARS = 2000
MAX_HISTORY = 8
MAX_SHOWN = 6

_ABOUT_RE = re.compile(r"^\s*(?:please )?tell me (?:more )?about (.+)$", re.IGNORECASE)


class BadRequest(ValueError):
    pass


def clean_messages(raw) -> list[dict]:
    """Only user/assistant text gets through: never "system" or extra fields."""
    if not isinstance(raw, list) or not raw:
        raise BadRequest("messages is required and must be a non-empty list")
    cleaned = []
    for m in raw[-(MAX_HISTORY + 1):]:
        if not isinstance(m, dict) or m.get("role") not in ("user", "assistant") or not isinstance(m.get("content"), str):
            raise BadRequest("each message needs a role (user or assistant) and text content")
        limit = MAX_MESSAGE_CHARS if m["role"] == "user" else MAX_REPLY_CHARS
        content = m["content"].strip()
        if m is raw[-1] and len(content) > limit:
            raise BadRequest(f"Please keep your question under {limit} characters.")
        if content:
            cleaned.append({"role": m["role"], "content": content[:limit]})
    if not cleaned or cleaned[-1]["role"] != "user" or raw[-1].get("role") != "user":
        raise BadRequest("the last message must be a question from the user")
    return cleaned


def clean_shown_ids(raw) -> list[int]:
    if not isinstance(raw, list):
        return []
    return [i for i in raw if isinstance(i, int) and not isinstance(i, bool) and i > 0][:MAX_SHOWN]


def mentioned_wines(text: str, wines: list[dict]) -> list[dict]:
    """Show cards for the wines the answer talks about, not everything we retrieved."""
    squash = lambda s: re.sub(r"[^a-z0-9]+", " ", normalise(s)).strip()  # noqa: E731
    answer = squash(text)
    named = [w for w in wines if squash(re.sub(r"\s*\([^()]*\)\s*$", "", w["title"])) in answer]
    return named or wines


def answer(messages: list[dict], shown_ids: list[int]) -> dict:
    query = messages[-1]["content"]
    history = messages[:-1]
    earlier = [m["content"] for m in history if m["role"] == "user"]

    if is_knowledge_question(query) and not (earlier and is_follow_up(query)):
        return {"text": generate_recommendation(query, history, None), "wines": []}

    about = _ABOUT_RE.match(query)
    wine = find_wine_by_title(about.group(1)) if about else None
    if wine:
        return {"text": generate_recommendation(query, history, [wine]), "wines": [wine]}

    shown = get_wines_by_ids(shown_ids) if earlier and is_follow_up(query) else []
    searches, exclude = plan_chat_searches(query, earlier, shown)
    wines = run_searches(searches, exclude=exclude)
    if read_refinement(query).elsewhere:
        wines = drop_seen_places(wines, shown)
    text = generate_recommendation(query, history, wines)
    return {"text": text, "wines": mentioned_wines(text, wines)}
