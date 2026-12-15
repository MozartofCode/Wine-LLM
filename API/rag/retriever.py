from __future__ import annotations

import hashlib
import logging
import re
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from datetime import datetime, timezone

import httpx
from postgrest.exceptions import APIError

from db.remember import DAY, remember
from db.supabase_client import get_supabase_client
from rag.embeddings import EmbeddingsUnavailable, embed_for_request
from rag.query import VOCAB, Search, is_follow_up, note_words, normalise, parse_searches, read_refinement

log = logging.getLogger(__name__)

TOP_K = 6
CANDIDATES = 50  # the most match_wines returns; used when we filter further in Python
WORD_CANDIDATES = 200
MAX_WORD_QUERIES = 4
MAX_QUERY_CHARS = 1000
PUBLIC_COLUMNS = (
    "id,title,variety,country,province,region_1,region_2,winery,"
    "designation,points,price,description,taster_name"
)
_GRAPE_COUNTS = VOCAB["grape_counts"]
_VARIETIES = frozenset(VOCAB["varieties"])
_COUNTRIES = frozenset(VOCAB["countries"])


def get_filter_options() -> dict:
    return {"varieties": VOCAB["varieties"], "countries": VOCAB["countries"]}


# --- Style (red/white/...) ----------------------------------------------------
# The dataset has no colour column, so read it from the grape and title. Grapes
# we don't recognise stay "unknown" and are never filtered out.

_WHITE = {
    "chardonnay", "riesling", "sauvignon blanc", "sauvignon", "fume blanc", "white blend", "pinot gris", "pinot grigio",
    "gruner veltliner", "viognier", "portuguese white", "gewurztraminer", "bordeaux-style white blend", "chenin blanc",
    "albarino", "alvarinho", "rhone-style white blend", "pinot blanc", "pinot bianco", "moscato", "muscat", "verdejo",
    "torrontes", "melon", "garganega", "vermentino", "roussanne", "marsanne", "verdicchio", "semillon", "turbiana",
    "fiano", "grenache blanc", "vernaccia", "friulano", "viura", "greco", "grillo", "godello", "arneis", "ribolla gialla",
    "falanghina", "sauvignon blanc-semillon", "arinto", "cortese", "assyrtiko", "silvaner", "sylvaner", "furmint",
}
_RED = {
    "pinot noir", "pinot nero", "spatburgunder", "cabernet sauvignon", "red blend", "bordeaux-style red blend", "syrah",
    "shiraz", "merlot", "zinfandel", "primitivo", "malbec", "sangiovese", "sangiovese grosso", "nebbiolo", "portuguese red",
    "tempranillo", "tempranillo blend", "tinto fino", "tinta de toro", "rhone-style red blend", "cabernet franc", "gamay",
    "petite sirah", "grenache", "garnacha", "barbera", "carmenere", "corvina, rondinella, molinara", "nero d'avola",
    "aglianico", "petit verdot", "meritage", "mourvedre", "monastrell", "blaufrankisch", "montepulciano", "g-s-m",
    "zweigelt", "mencia", "dolcetto", "tannat", "touriga nacional", "pinotage", "cabernet sauvignon-merlot",
    "nerello mascalese", "bonarda", "cabernet sauvignon-syrah", "sagrantino", "malbec-merlot", "cabernet blend",
    "negroamaro", "lagrein", "carignan", "st. laurent", "agiorgitiko",
}
_SPARKLING_RE = re.compile(
    r"\b(?:brut|sparkling|spumante|cava|champagne|cremant|prosecco|glera|sekt|franciacorta|blanc de (?:blancs|noirs))\b"
)
_SWEET_RE = re.compile(
    r"\b(?:port|late harvest|ice ?wine|eiswein|sauternes|tokaji|passito|vin santo|auslese|beerenauslese|trockenbeerenauslese|"
    r"moscato|pedro ximenez|recioto|dessert)\b"
)
_ROSE_RE = re.compile(r"\b(?:rose|rosado|rosato|blush)\b")


def wine_style(wine: dict) -> str:
    variety = normalise(wine.get("variety") or "")
    label = f"{variety} {normalise(wine.get('title') or '')}"
    if _SPARKLING_RE.search(label):
        return "sparkling"
    if _ROSE_RE.search(variety):
        return "rose"
    if _SWEET_RE.search(label):
        return "sweet"
    if variety in _WHITE:
        return "white"
    if variety in _RED:
        return "red"
    return "unknown"


_SPARKLING_GRAPES = {"sparkling blend", "champagne blend", "glera", "prosecco", "portuguese sparkling"}
_SWEET_GRAPES = {"port", "tokaji", "moscato", "pedro ximenez"}
_GRAPES_OF = {
    style: [v for v in VOCAB["varieties"] if normalise(v) in grapes or (style == "rose" and _ROSE_RE.search(normalise(v)))]
    for style, grapes in (
        ("red", _RED), ("white", _WHITE), ("sparkling", _SPARKLING_GRAPES), ("sweet", _SWEET_GRAPES), ("rose", set())
    )
}


def _in_place(wine: dict, place: str) -> bool:
    where = " | ".join(str(wine.get(k) or "") for k in ("province", "region_1", "region_2", "designation", "title"))
    return re.search(rf"(?<!\w){re.escape(place)}(?!\w)", normalise(where)) is not None


def _price_ok(wine: dict, search: Search) -> bool:
    price = wine.get("price")
    if search.price_min is None and search.price_max is None:
        return True
    if price is None:
        return False
    return (search.price_min is None or price >= search.price_min) and (
        search.price_max is None or price <= search.price_max
    )


def _unwanted(wine: dict, search: Search) -> bool:
    labels = (wine.get("variety"), wine.get("country"), f"style:{wine_style(wine)}")
    return any(a in labels or _in_place(wine, a) for a in search.avoid)


def rank_candidates(search: Search, candidates: list[dict], limit: int, exclude: frozenset[int] = frozenset()) -> list[dict]:
    """Keep the closest wines that fit. Price is a hard limit; place and style
    are only relaxed when fewer than two wines match them."""
    unique = {w["id"]: w for w in sorted(candidates, key=lambda w: w["distance"], reverse=True)}
    pool = sorted(
        (w for w in unique.values() if w["id"] not in exclude and _price_ok(w, search) and not _unwanted(w, search)),
        key=lambda w: w["distance"],
    )

    def fits(wine: dict) -> bool:
        if search.place and not _in_place(wine, search.place):
            return False
        if not search.style:
            return True
        style = wine_style(wine)
        # An unrecognised grape is still a still wine: red or white, we can't say which.
        return style == search.style or (style == "unknown" and search.style in ("red", "white"))

    matching = [w for w in pool if fits(w)]
    if len(matching) >= 2:
        return matching[:limit]
    rest = [w for w in pool if not fits(w)]
    return (matching + rest)[: min(limit, 3)]


def _match(embedding: list[float], search: Search, variety: str | None, count: int) -> list[dict]:
    response = get_supabase_client().rpc(
        "match_wines",
        {
            "query_embedding": embedding,
            "match_count": count,
            "filter_variety": variety,
            "filter_country": search.country,
            # The SQL filter is "price < x"; people who say "$20" mean 20 is fine.
            "filter_price_lt": search.price_max + 0.01 if search.price_max is not None else None,
        },
    ).execute()
    return response.data or []


# Half the notes that say "salmon" describe the colour of a rosé, not the fish.
_SALMON_COLOUR_RE = re.compile(
    r"\b(?:pale|light|pink|deep|pretty|attractive)[ ,-]+salmon\b|"
    r"\bsalmon[ -](?:pink|colou?r(?:ed)?|hued?|in (?:colou?r|hue)|shade|tinge[sd]?|tint(?:ed)?|peach|orange|copper|gr[ea]y)"
)


def _note_text(wine: dict) -> str:
    return _SALMON_COLOUR_RE.sub(" ", normalise(wine["description"]))


def _typical_grapes(words: list[str], weight: dict[str, float], per_word: list[list[dict]]) -> dict[str, float]:
    """Which grapes do reviewers connect with these words? A grape that turns up in
    notes about steak far more often than chance is a better answer to "steak" than
    the one odd wine that happens to mention it. Adds at most one word's weight."""
    total = sum(_GRAPE_COUNTS.values())
    suits: dict[str, float] = {}
    for word, wines in zip(words, per_word):
        seen = Counter(w["variety"] for w in wines)
        # The + 3 keeps a rare grape with one mention from looking special.
        lift = {v: n / (_GRAPE_COUNTS.get(v, 0) / total * len(wines) + 3) for v, n in seen.items()}
        top = max(lift.values(), default=0)
        for v, x in lift.items():
            suits[v] = suits.get(v, 0.0) + weight[word] * x / top
    return suits


def _match_by_words(search: Search) -> list[dict]:
    """Used when embeddings are unavailable: look for the question's own words
    in the tasting notes. Weaker than meaning-based search, better than an error."""
    client = get_supabase_client()
    # A place has few enough wines to sort out later, and grapes alone would miss
    # some there: a sparkling Chardonnay from Champagne is labelled Chardonnay.
    grapes = search.varieties or (_GRAPES_OF[search.style] if search.style and not search.place else [])

    def fetch(query, by_score: bool = True) -> list[dict]:
        if grapes:
            query = query.in_("variety", grapes)
        if search.country:
            query = query.eq("country", search.country)
        if search.price_min is not None:
            query = query.gte("price", search.price_min)
        if search.price_max is not None:
            query = query.lte("price", search.price_max)
        if by_score:
            query = query.order("points", desc=True).order("id")
        return query.limit(WORD_CANDIDATES).execute().data or []

    words = note_words(search)
    weight = dict.fromkeys(words, 0.0)
    rows: dict[int, dict] = {}
    if search.place:
        found = fetch(client.rpc("wines_named", {"q": name_query(search.place)}).select(PUBLIC_COLUMNS))
        rows = {w["id"]: w for w in found}
        weight = dict.fromkeys(words, 1.0)
    else:
        # One query per word, unsorted: sorting every "fresh" wine would time out.
        asked = words[:MAX_WORD_QUERIES]
        per_word = at_once(
            lambda word: fetch(client.rpc("wines_described", {"q": word}).select(PUBLIC_COLUMNS), by_score=False), asked
        )
        if "salmon" in asked:
            i = asked.index("salmon")
            per_word[i] = [w for w in per_word[i] if "salmon" in _note_text(w)]
        for word, found in zip(asked, per_word):
            rows.update({w["id"]: w for w in found})
            weight[word] = 1 / len(found) if found else 0.0  # "sushi" says more than "fresh"
    if len(rows) < TOP_K:
        rows.update({w["id"]: w for w in fetch(client.table("wines").select(PUBLIC_COLUMNS))})

    suits = {} if search.place or search.varieties else _typical_grapes(words, weight, per_word)

    def relevance(wine: dict) -> float:
        note = _note_text(wine)
        return sum(weight[w] for w in words if w in note) + suits.get(wine["variety"], 0.0)

    ranked = sorted(rows.values(), key=lambda w: (-relevance(w), -(w["points"] or 0), w["id"]))
    return [{**w, "distance": float(i)} for i, w in enumerate(ranked)]


def name_query(text: str) -> str:
    """"Ridge Mont" -> "ridge:* & mont:*", so half-typed names match.

    Only letters and digits survive, so nothing typed can change the query. "a:*" would
    match nearly every wine and time out, so a single letter only matches itself."""
    words = re.findall(r"[a-z0-9]+", normalise(text))[:8]
    if all(len(w) < 2 for w in words):
        return ""
    return " & ".join(f"{w}:*" if len(w) > 1 else w for w in words)


def at_once(fn, *items) -> list:
    """Like list(map(...)), but a visitor waits for the slowest lookup, not the sum."""
    if len(items[0]) < 2:
        return list(map(fn, *items))
    with ThreadPoolExecutor(max_workers=len(items[0])) as pool:
        return list(pool.map(fn, *items))


def _find(search: Search, embedding: list[float] | None, count: int) -> list[dict]:
    if embedding is not None:
        try:
            per_grape = at_once(lambda grape: _match(embedding, search, grape, count), search.varieties or [None])
            found = [w for wines in per_grape for w in wines]
            if found:
                return found
        except (APIError, httpx.HTTPError) as exc:  # e.g. the first search for a big country timing out
            log.warning("meaning-based search failed, searching by words instead: %s", exc)
    return _match_by_words(search)


def run_searches(searches: list[Search], top_k: int = TOP_K, exclude: frozenset[int] = frozenset()) -> list[dict]:
    """Run every search and return one list, taking turns between searches."""
    try:
        embeddings = embed_for_request([s.text[:MAX_QUERY_CHARS] for s in searches])
    except EmbeddingsUnavailable as exc:
        log.warning("embeddings unavailable, searching by words instead: %s", exc)
        embeddings = [None] * len(searches)
    per_search = max(2, -(-top_k // len(searches)))

    def best(search: Search, embedding: list[float] | None) -> list[dict]:
        picky = bool(search.place or search.style or search.price_min is not None or search.avoid or exclude)
        candidates = _find(search, embedding, CANDIDATES if picky else per_search)
        return rank_candidates(search, candidates, per_search, exclude)

    results = at_once(best, searches, embeddings)

    merged: dict[int, dict] = {}
    for i in range(per_search):
        for wines in results:
            if i < len(wines):
                merged.setdefault(wines[i]["id"], wines[i])
    return list(merged.values())[:top_k]


def search_wines(query: str, top_k: int = TOP_K) -> list[dict]:
    return run_searches(parse_searches(query), top_k)


def plan_chat_searches(
    query: str, earlier: list[str], shown: list[dict]
) -> tuple[list[Search], frozenset[int]]:
    """Read the latest message in the light of the conversation.

    "Show me something cheaper" keeps the original request (the last message
    that stood on its own), lowers the price below what was shown, and skips
    wines the visitor has already seen.
    """
    current = parse_searches(query)
    if not earlier or not is_follow_up(query):
        return current, frozenset()

    base_text = next((m for m in reversed(earlier) if not is_follow_up(m)), earlier[0])
    refinement = read_refinement(query)
    new = current[0]
    prices = sorted(w["price"] for w in shown if w.get("price") is not None)

    planned = []
    for base in parse_searches(base_text):
        s = replace(
            base,
            text=", ".join(t for t in (base.text, refinement.hint) if t),
            varieties=new.varieties or base.varieties,
            style=new.style or (None if new.varieties else base.style),
            price_min=new.price_min if new.price_min is not None else base.price_min,
            price_max=new.price_max if new.price_max is not None else base.price_max,
            avoid=(base.avoid | new.avoid) - {*new.varieties, new.country, new.place, f"style:{new.style}"},
        )
        if new.country:
            s = replace(s, country=new.country, place=new.place, text=f"{s.text}, {query}")
        elif refinement.elsewhere:
            s = replace(s, country=None, place=None)
        if refinement.cheaper and prices:
            middle = prices[len(prices) // 2]
            below = [p for p in prices if p < middle]
            s = replace(s, price_min=None, price_max=(below[-1] if below else middle - 1))
        if refinement.pricier and prices:
            s = replace(s, price_min=prices[-1], price_max=None)
        planned.append(s)
    return planned, frozenset(w["id"] for w in shown)


def drop_seen_places(wines: list[dict], shown: list[dict]) -> list[dict]:
    """For "a different region": leave out provinces the visitor just saw."""
    seen = {w.get("province") for w in shown if w.get("province")}
    elsewhere = [w for w in wines if w.get("province") not in seen]
    return elsewhere or wines


_SORTS = {
    "points_desc": ("points", True),
    "price_asc": ("price", False),
    "price_desc": ("price", True),
}


@remember(size=500, seconds=DAY)
def list_wines(
    variety: list[str] | None = None,
    country: list[str] | None = None,
    price_min: float | None = None,
    price_max: float | None = None,
    sort: str = "points_desc",
    page: int = 1,
    page_size: int = 24,
    q: str = "",
) -> dict:
    client = get_supabase_client()
    name = name_query(q)
    nothing = {"wines": [], "total": 0, "page": page, "page_size": page_size}
    if q.strip() and not name:  # only punctuation, or a single letter
        return nothing
    # Only grapes and countries we have: quotes inside a made-up one could rewrite the list.
    variety = variety and [v for v in variety if v in _VARIETIES]
    country = country and [c for c in country if c in _COUNTRIES]
    if variety == [] or country == []:
        return nothing
    if name:
        query = client.rpc("wines_named", {"q": name}, count="exact").select(PUBLIC_COLUMNS)
    else:
        query = client.table("wines").select(PUBLIC_COLUMNS, count="exact")

    for column, values in (("variety", variety), ("country", country)):
        if values:
            # A list, even of one, stops Postgres reading the index in sorted order.
            query = query.eq(column, values[0]) if len(values) == 1 else query.in_(column, values)
    if price_min is not None:
        query = query.gte("price", price_min)
    if price_max is not None:
        query = query.lte("price", price_max)

    column, desc = _SORTS.get(sort, _SORTS["points_desc"])

    start = (page - 1) * page_size
    end = start + page_size - 1
    # Many wines share a score or price; the id keeps pages from repeating or skipping any.
    # (Don't add nullsfirst: it stops Postgres using the index, 12 ms becomes 5 s.)
    try:
        response = query.order(column, desc=desc).order("id").range(start, end).execute()
    except APIError as exc:
        if exc.code == "PGRST103":  # a page past the end, e.g. from an old link
            return nothing
        raise

    return {
        "wines": response.data,
        "total": response.count,
        "page": page,
        "page_size": page_size,
    }


def get_wines_by_ids(ids: list[int]) -> list[dict]:
    if not ids:
        return []
    client = get_supabase_client()
    response = client.table("wines").select(PUBLIC_COLUMNS).in_("id", ids).execute()
    by_id = {w["id"]: w for w in response.data}
    return [by_id[i] for i in ids if i in by_id]


def find_wine_by_title(title: str) -> dict | None:
    """The wine someone asks about by name, e.g. from a wine page."""
    name = name_query(title)
    if not name:
        return None
    rows = get_supabase_client().rpc("wines_named", {"q": name}).select(PUBLIC_COLUMNS).limit(20).execute().data or []
    return min(rows, key=lambda w: abs(len(w["title"]) - len(title)), default=None)


def get_wine_of_the_day() -> dict | None:
    # UTC, so it changes at the same moment as the other daily content.
    return _wine_of(datetime.now(timezone.utc).date().isoformat())


@remember(size=2, seconds=DAY)
def _wine_of(day: str) -> dict | None:
    client = get_supabase_client()
    total = client.table("wines").select("id", count="exact").limit(1).execute().count or 0
    if total == 0:
        return None
    offset = int(hashlib.sha256(day.encode()).hexdigest(), 16) % total
    # Id only: skipping through full rows this deep runs into the statement timeout.
    row = client.table("wines").select("id").order("id").range(offset, offset).execute().data
    return get_wine(row[0]["id"]) if row else None


@remember(size=2000, seconds=DAY)
def get_wine(wine_id: int) -> dict | None:
    client = get_supabase_client()
    response = client.table("wines").select(PUBLIC_COLUMNS).eq("id", wine_id).limit(1).execute()
    return response.data[0] if response.data else None


@remember(size=2000, seconds=DAY)
def get_similar_wines(wine_id: int, top_k: int = 4) -> list[dict]:
    client = get_supabase_client()
    source = client.table("wines").select("embedding").eq("id", wine_id).limit(1).execute()
    if not source.data or source.data[0].get("embedding") is None:
        return []

    response = client.rpc(
        "match_wines",
        {
            "query_embedding": source.data[0]["embedding"],
            "match_count": top_k + 1,
            "filter_variety": None,
            "filter_country": None,
            "filter_price_lt": None,
        },
    ).execute()
    return [w for w in response.data if w["id"] != wine_id][:top_k]
