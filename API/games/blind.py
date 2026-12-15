"""Daily puzzle (Guess the Grape) + side-game helpers.

Picks real wines from the catalog and redacts every word that would give the
grape away, so players have to guess from the tasting note alone.
"""
from __future__ import annotations

import hashlib
import random
import re
from datetime import date, datetime, timezone

from db.remember import HOUR, remember
from db.supabase_client import get_supabase_client
from rag.excerpt import excerpt, taste_words
from rag.retriever import PUBLIC_COLUMNS, at_once

# Single-grape wines that are common in the dataset and recognisable to players.
# Blends are excluded because "Red Blend" is not a fair answer.
GUESSABLE_VARIETIES = [
    "Pinot Noir",
    "Chardonnay",
    "Cabernet Sauvignon",
    "Riesling",
    "Sauvignon Blanc",
    "Syrah",
    "Merlot",
    "Zinfandel",
    "Malbec",
    "Sangiovese",
    "Nebbiolo",
    "Tempranillo",
    "Pinot Gris",
    "Cabernet Franc",
    "Grüner Veltliner",
    "Viognier",
    "Gewürztraminer",
    "Gamay",
    "Grenache",
]

# Dataset labels that should count as the same answer.
ALIASES = {
    "Shiraz": "Syrah",
    "Pinot Grigio": "Pinot Gris",
    "Garnacha": "Grenache",
}

# The grapes that have a lesson, so a practice answer can link to one.
PRACTICE_VARIETIES = [
    "Cabernet Sauvignon", "Merlot", "Pinot Noir", "Syrah", "Grenache", "Tempranillo", "Sangiovese", "Nebbiolo",
    "Malbec", "Zinfandel", "Chardonnay", "Sauvignon Blanc", "Riesling", "Pinot Gris", "Chenin Blanc",
]

# Extra words that would make each grape too easy (synonyms, signature regions).
GIVEAWAYS = {
    "Pinot Noir": ["pinot", "noir", "burgundy", "bourgogne", "spätburgunder"],
    "Chardonnay": ["chardonnay", "chablis", "burgundy", "bourgogne", "meursault"],
    "Cabernet Sauvignon": ["cabernet", "cab", "sauvignon", "napa"],
    "Riesling": ["riesling", "kabinett", "spätlese", "auslese", "mosel"],
    "Sauvignon Blanc": ["sauvignon", "blanc", "sancerre", "marlborough", "fumé"],
    "Syrah": ["syrah", "shiraz", "hermitage", "côte-rôtie", "barossa"],
    "Merlot": ["merlot", "pomerol"],
    "Zinfandel": ["zinfandel", "zin", "primitivo"],
    "Malbec": ["malbec", "mendoza", "cahors"],
    "Sangiovese": ["sangiovese", "chianti", "brunello", "montalcino", "montepulciano"],
    "Nebbiolo": ["nebbiolo", "barolo", "barbaresco", "langhe"],
    "Tempranillo": ["tempranillo", "rioja", "ribera", "tinto"],
    "Pinot Gris": ["pinot", "gris", "grigio"],
    "Cabernet Franc": ["cabernet", "franc", "chinon"],
    "Grüner Veltliner": ["grüner", "gruner", "veltliner", "grüner veltliner"],
    "Viognier": ["viognier", "condrieu"],
    "Gewürztraminer": ["gewürztraminer", "gewurztraminer", "gewürz", "traminer"],
    "Gamay": ["gamay", "beaujolais", "morgon", "fleurie"],
    "Grenache": ["grenache", "garnacha", "châteauneuf"],
    "Chenin Blanc": ["chenin", "blanc", "vouvray", "steen"],
}

COUNTRY_ADJECTIVES = [
    "french", "italian", "spanish", "american", "californian", "german",
    "austrian", "australian", "argentine", "argentinian", "chilean",
    "portuguese", "oregon", "washington", "new zealand", "kiwi", "aussie",
]

MASK = "▇▇▇"
LAUNCH_DATE = date(2026, 11, 16)
PRACTICE_BATCH = 30
# The games deal from a pool of random wines that is redrawn every hour, instead
# of a dozen database lookups per round.
RANDOM_POOL = 400
GRAPE_POOL = 60
_DATASET_LABELS = GUESSABLE_VARIETIES + list(ALIASES.keys())


def canonical_variety(variety: str | None) -> str | None:
    if variety is None:
        return None
    return ALIASES.get(variety, variety)


def _redact(text: str, wine: dict) -> str:
    variety = canonical_variety(wine.get("variety")) or ""
    terms: set[str] = {variety, wine.get("variety") or ""}
    terms.update(GIVEAWAYS.get(variety, []))
    for field in ("country", "province", "region_1", "region_2", "winery", "designation"):
        value = wine.get(field)
        if value:
            terms.add(value)
            # Also mask the distinctive words of multi-word names ("Willamette Valley").
            terms.update(w for w in re.split(r"[\s\-']+", value) if len(w) > 4)
    terms.update(COUNTRY_ADJECTIVES)
    terms = {t for t in terms if t and len(t) > 2}

    for term in sorted(terms, key=len, reverse=True):
        text = re.sub(rf"(?<!\w){re.escape(term)}(?:e?s|'s)?(?!\w)", MASK, text, flags=re.IGNORECASE)
    # Collapse runs like "▇▇▇ ▇▇▇" into a single mask.
    return re.sub(rf"{MASK}(?:[\s\-']+{MASK})+", MASK, text)


def _public_puzzle(wine: dict, number: int | None = None) -> dict:
    variety = canonical_variety(wine["variety"])
    return {
        "number": number,
        "wine_id": wine["id"],
        "note": _redact(excerpt(wine["description"]), wine),
        "clues": {
            "price": wine.get("price"),
            "points": wine.get("points"),
            "country": wine.get("country"),
            "province": wine.get("province"),
        },
        "answer": variety,
        "options": GUESSABLE_VARIETIES,
    }


def _clues_in_note(wine: dict) -> int:
    """How much the line that players see tells them, once the giveaways are hidden."""
    return taste_words(_redact(excerpt(wine.get("description")), wine))


def _guessable_query(client, columns: str, count: str | None = None):
    query = client.table("wines").select(columns, count=count) if count else client.table("wines").select(columns)
    return query.in_("variety", _DATASET_LABELS).gte("points", 88).not_.is_("price", "null")


_daily_cache: dict[str, dict] = {}


def get_daily_blind(today: date | None = None) -> dict | None:
    # UTC so the puzzle flips at the same moment as the frontend's daily cards.
    today = today or datetime.now(timezone.utc).date()
    key = today.isoformat()
    if key in _daily_cache:
        return _daily_cache[key]

    client = get_supabase_client()
    total = _guessable_query(client, "id", count="exact").limit(1).execute().count or 0
    if total == 0:
        return None

    offset = int(hashlib.sha256(f"blind:{key}".encode()).hexdigest(), 16) % total
    # Find ids first (index-only, cheap), then fetch only those rows: skipping
    # through full rows to a deep offset is too slow for the public role's timeout.
    id_rows = _guessable_query(client, "id").order("id").range(offset, offset + 9).execute().data or []
    ids = [r["id"] for r in id_rows]
    if not ids:
        return None
    by_id = {w["id"]: w for w in client.table("wines").select(PUBLIC_COLUMNS).in_("id", ids).execute().data or []}
    rows = [by_id[i] for i in ids if i in by_id]
    if not rows:
        return None
    # The line that says most about the taste makes the fairest puzzle.
    wine = max(rows, key=_clues_in_note)

    number = (today - LAUNCH_DATE).days + 1
    puzzle = _public_puzzle(wine, number=max(number, 1))
    _daily_cache.clear()
    _daily_cache[key] = puzzle
    return puzzle


@remember(size=1, seconds=HOUR)
def _random_pool() -> list[dict]:
    """Random wines that have both price and points."""
    client = get_supabase_client()
    total = client.table("wines").select("id", count="exact").limit(1).execute().count or 0
    ids = random.sample(range(1, total + 1), min(RANDOM_POOL, total))  # the import numbers wines from 1
    query = client.table("wines").select(PUBLIC_COLUMNS).in_("id", ids)
    return query.not_.is_("price", "null").not_.is_("points", "null").execute().data or []


@remember(size=50, seconds=HOUR)
def _grape_pool(variety: str) -> list[dict]:
    """Well-scored wines of one grape, from a random place in the catalogue."""
    client = get_supabase_client()
    labels = [variety] + [k for k, v in ALIASES.items() if v == variety]

    def query(count=None):
        return client.table("wines").select("id", count=count).in_("variety", labels).gte("points", 87)

    total = query("exact").limit(1).execute().count or 0
    if total == 0:
        return []
    offset = random.randrange(max(total - GRAPE_POOL, 0) + 1)
    # id-only lookups use an index; full rows are fetched once, below.
    ids = [r["id"] for r in query().order("id").range(offset, offset + GRAPE_POOL - 1).execute().data or []]
    return client.table("wines").select(PUBLIC_COLUMNS).in_("id", ids).execute().data or []


def get_random_wines(count: int = 10) -> list[dict]:
    """Random wines for Higher or Lower."""
    pool = _random_pool()
    return random.sample(pool, min(count, len(pool)))


def get_grape_match_round(size: int = 4) -> list[dict]:
    """`size` wines, each a different guessable grape, with redacted notes."""
    pools = at_once(_grape_pool, random.sample(GUESSABLE_VARIETIES, size))
    # The best of a few random wines, so that nobody gets a line about the winery's history.
    return [_public_puzzle(max(random.sample(pool, min(5, len(pool))), key=_clues_in_note)) for pool in pools if pool]


_STRUCTURE_RE = re.compile(r"\b(?:tannins?|tannic|acid\w*|bod(?:y|ied)|crisp|sweet\w*|dry|full|light|rich)\b", re.IGNORECASE)


def _names_another_grape(note: str, variety: str) -> bool:
    others = {v for v in _DATASET_LABELS + PRACTICE_VARIETIES if canonical_variety(v) != variety}
    return any(re.search(rf"(?<!\w){re.escape(v)}(?!\w)", note, re.IGNORECASE) for v in others)


def best_practice_note(wines: list[dict], variety: str) -> dict | None:
    """The line that says most about structure. Lines that say nothing about it, or that
    name another grape ("blended with Merlot"), are not fair questions."""

    def structure(wine: dict) -> int:
        return len({m.lower() for m in _STRUCTURE_RE.findall(excerpt(wine["description"]))})

    fair = [w for w in wines if structure(w) and not _names_another_grape(excerpt(w["description"]), variety)]
    return max(fair, key=lambda w: (structure(w), _clues_in_note(w)), default=None)


def get_practice_note(variety: str) -> dict | None:
    """A random real note for one grape, with the grape hidden."""
    pool = _grape_pool(variety)
    wines = random.sample(pool, min(PRACTICE_BATCH, len(pool)))
    wine = best_practice_note(wines, variety)
    return {**_public_puzzle(wine), "title": wine["title"]} if wine else None
