"""Saved progress: a nickname and a code instead of an account.

No password and no email, so there is nothing worth stealing and nothing to reuse
elsewhere. The code is made here, shown once to its owner, and stored only as a hash.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import secrets

from db.supabase_client import get_supabase_client

with open(os.path.join(os.path.dirname(__file__), "words.txt"), encoding="utf-8") as f:
    WORDS = f.read().split()

CODE_WORDS = 6  # about 54 bits: guessing one is hopeless, even without the limits in app.py
MAX_BYTES = 600_000
MAX_NICKNAME = 30
# What the browser keeps, minus "night": the names in a Tasting Night belong to other people.
FIELDS = ("streak", "daysPlayed", "blind", "sipsRead", "stamps", "highScores", "saved", "tastings", "nightsHosted", "cards")


class BadProfile(ValueError):
    """Something a visitor can fix. The message is shown to them."""


def new_code() -> str:
    return "-".join(secrets.choice(WORDS) for _ in range(CODE_WORDS))


def hash_code(code) -> str:
    """People may type spaces or capitals; the words are what counts."""
    words = re.findall(r"[a-z]+", code[:200].lower()) if isinstance(code, str) else []
    if len(words) != CODE_WORDS:
        raise BadProfile(f"A save code has {CODE_WORDS} words, like maple-river-candle-stone-violet-harbor.")
    return hashlib.sha256("-".join(words).encode()).hexdigest()


def clean_nickname(raw) -> str:
    name = " ".join("".join(c for c in raw if c.isprintable()).split())[:MAX_NICKNAME].strip() if isinstance(raw, str) else ""
    if not name:
        raise BadProfile("Please pick a nickname.")
    return name


def clean_progress(raw) -> dict:
    """The browser checks every detail again when it loads this. Here: only known parts, and storable."""
    if not isinstance(raw, dict) or not isinstance(raw.get("streak"), dict):
        raise BadProfile("There is no progress to save.")
    progress = {k: raw[k] for k in FIELDS if k in raw}
    try:
        size = len(json.dumps(progress, ensure_ascii=False, allow_nan=False).encode())
    except (ValueError, RecursionError):  # NaN, or half of an emoji
        raise BadProfile("That progress can't be saved.")
    if size > MAX_BYTES:
        raise BadProfile("There is too much to save. Download a backup instead.")
    if "\\u0000" in json.dumps(progress):  # the one character the database refuses
        raise BadProfile("That progress can't be saved.")
    return progress


def clean_version(raw) -> int:
    if isinstance(raw, bool) or not isinstance(raw, int) or not 0 < raw < 2**31 - 1:
        raise BadProfile("version is required")
    return raw


def _call(name: str, **params):
    return get_supabase_client().rpc(name, params).execute().data


def create(nickname, progress) -> dict | None:
    """None when there is no room for new profiles."""
    nickname, progress, code = clean_nickname(nickname), clean_progress(progress), new_code()
    if not _call("progress_create", p_hash=hash_code(code), p_nickname=nickname, p_progress=progress):
        return None
    return {"code": code, "nickname": nickname, "version": 1}


def load(code) -> dict | None:
    return _call("progress_load", p_hash=hash_code(code))


def save(code, version, nickname, progress) -> dict | None:
    """The new version, or the other device's copy with "conflict", or None if the profile is gone."""
    return _call(
        "progress_save",
        p_hash=hash_code(code),
        p_version=clean_version(version),
        p_nickname=clean_nickname(nickname),
        p_progress=clean_progress(progress),
    )


def delete(code) -> None:
    _call("progress_delete", p_hash=hash_code(code))
