"""Turn a shopper's or student's sentence into one or more structured searches.

Pure text in, dataclasses out: no network, no database. Everything here is
rule-based so it is free, instant and testable (see tests/test_query.py).
"""
from __future__ import annotations

import json
import os
import re
import unicodedata
from dataclasses import dataclass, field, replace
from typing import Optional

_HERE = os.path.dirname(__file__)
with open(os.path.join(_HERE, "vocab.json"), encoding="utf-8") as f:
    VOCAB = json.load(f)
with open(os.path.join(_HERE, "places.json"), encoding="utf-8") as f:
    _PLACES = json.load(f)

MAX_SEARCHES = 3


@dataclass
class Search:
    """One thing to look for. An empty field means "no preference"."""

    text: str
    varieties: list[str] = field(default_factory=list)
    country: Optional[str] = None
    place: Optional[str] = None  # normalised, matched against province/region/title
    style: Optional[str] = None  # red | white | rose | sparkling | sweet
    price_min: Optional[float] = None
    price_max: Optional[float] = None
    avoid: frozenset[str] = frozenset()  # grapes, countries, places and "style:red" the visitor does not want


def normalise(text: str) -> str:
    """Lower-case and strip accents, so "Rhone" finds "Rhône"."""
    decomposed = unicodedata.normalize("NFKD", text.replace("’", "'"))
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower()


# --- Vocabulary -------------------------------------------------------------

# Dataset grape labels that are also everyday words in a wine question.
_IGNORED_VARIETIES = {"other", "apple", "melon", "debit", "emir", "siria", "rose"}

# The same grape under different labels: asking for one should find them all.
_SYNONYMS = [
    ["Syrah", "Shiraz"],
    ["Pinot Gris", "Pinot Grigio"],
    ["Grenache", "Garnacha"],
    ["Pinot Noir", "Pinot Nero", "Spätburgunder"],
    ["Sangiovese", "Sangiovese Grosso"],
    ["Tempranillo", "Tinto Fino", "Tinta de Toro"],
    ["Glera", "Prosecco"],
    ["Albariño", "Alvarinho"],
    ["Mourvèdre", "Monastrell"],
]
_SAME_GRAPE = {v: group for group in _SYNONYMS for v in group}

_VARIETY_TERMS = {normalise(v): v for v in VOCAB["varieties"] if normalise(v) not in _IGNORED_VARIETIES}
_VARIETY_TERMS.update(
    {
        "cabernet": "Cabernet Sauvignon",
        "cab": "Cabernet Sauvignon",
        "cab franc": "Cabernet Franc",
        "zin": "Zinfandel",
        "sauv blanc": "Sauvignon Blanc",
        "gruner": "Grüner Veltliner",
        "gewurz": "Gewürztraminer",
    }
)

_COUNTRY_TERMS = {normalise(c): c for c in VOCAB["countries"] if c not in ("US", "Turkey")}
_COUNTRY_TERMS.update(
    {
        "french": "France", "italian": "Italy", "spanish": "Spain", "portuguese": "Portugal",
        "german": "Germany", "austrian": "Austria", "australian": "Australia", "aussie": "Australia",
        "argentine": "Argentina", "argentinian": "Argentina", "argentinean": "Argentina",
        "chilean": "Chile", "south african": "South Africa", "greek": "Greece", "hungarian": "Hungary",
        "israeli": "Israel", "lebanese": "Lebanon", "canadian": "Canada", "uruguayan": "Uruguay",
        "croatian": "Croatia", "slovenian": "Slovenia", "romanian": "Romania", "bulgarian": "Bulgaria",
        "moldovan": "Moldova", "mexican": "Mexico", "brazilian": "Brazil", "georgian": "Georgia",
        "turkish": "Turkey", "from turkey": "Turkey", "moroccan": "Morocco", "english": "England",
        "american": "US", "united states": "US", "usa": "US", "u.s.": "US",
    }
)

# How people say it -> (text to look for in the wine's place fields, country).
_PLACE_TERMS: dict[str, tuple[str, str]] = {}
for _name, _country in _PLACES.items():
    _clean = re.sub(r"\s*\((?:WA|OR|CA)\)$", "", _name)
    _PLACE_TERMS[normalise(_clean)] = (normalise(_clean), _country)
_PLACE_TERMS.update(
    {
        "californian": ("california", "US"), "napa": ("napa", "US"), "willamette": ("willamette", "US"),
        "tuscan": ("tuscany", "Italy"), "sicilian": ("sicilia", "Italy"), "sicily": ("sicilia", "Italy"),
        "brunello": ("brunello", "Italy"), "amarone": ("amarone", "Italy"), "valpolicella": ("valpolicella", "Italy"),
        "vino nobile": ("vino nobile", "Italy"), "etna": ("etna", "Italy"),
        "rhone": ("rhone", "France"), "northern rhone": ("northern rhone", "France"), "loire": ("loire", "France"),
        "beaujolais": ("beaujolais", "France"), "burgundian": ("burgundy", "France"), "st emilion": ("saint-emilion", "France"),
        "chateauneuf": ("chateauneuf-du-pape", "France"), "muscadet": ("muscadet", "France"), "cremant": ("cremant", "France"),
        "barossa": ("barossa", "Australia"), "maipo": ("maipo", "Chile"), "casablanca": ("casablanca", "Chile"),
        "mendozan": ("mendoza", "Argentina"), "otago": ("otago", "New Zealand"), "tokaj": ("tokaj", "Hungary"),
        "sherry": ("jerez", "Spain"),
    }
)
_VARIETY_TERMS.pop("sherry", None)

# "Italian sausage" and "French oak" are not a request for Italian or French wine.
_NOT_ORIGIN = (
    r"(?!\s+(?:oak|fries|toast|onion|restaurants?|bistro|food|cuisine|dish|dishes|salad|sausages?|dressing|bread|"
    r"takeout|cheeses?|meal|dinner|beans?|press|peppers?|vinegar|rub|bbq|barbecue|curry))"
)


def _pattern(terms) -> re.Pattern:
    ordered = sorted(terms, key=len, reverse=True)  # longest first: "cabernet franc" before "cabernet"
    return re.compile(r"(?<![\w-])(" + "|".join(map(re.escape, ordered)) + r")(?:'s|s)?(?![\w])" + _NOT_ORIGIN)


_ENTITY_RE = _pattern({*_VARIETY_TERMS, *_PLACE_TERMS, *_COUNTRY_TERMS})
# Only capitals count, so "let us" never means the United States.
_US_RE = re.compile(r"(?<![\w$])U\.?S\.?(?!\w)")

_FOOD_AFTER = r"(?!\s+(?:meats?|sauces?|curry|onions?|peppers?|snapper|beans?|fish|chocolate|rice|bread|asparagus|lentils|cabbage))"
_STYLE_RES = [
    ("sparkling", re.compile(r"\b(?:sparkling|bubbly|bubbles|fizz|fizzy|champagne|cava|prosecco|cremant)\b")),
    ("rose", re.compile(r"\brosés?\b|\b(?:rosado|rosato)\b|\brose wines?\b|\b(?:a|dry|pale|provence) rose\b(?! petal)")),
    ("sweet", re.compile(r"\b(?:dessert wines?|sweet (?:red |white )?wines?|late harvest|ice wine)\b")),
    ("red", re.compile(r"\breds?\b" + _FOOD_AFTER)),
    ("white", re.compile(r"\bwhites?\b" + _FOOD_AFTER)),
]


# --- Price ------------------------------------------------------------------

_N = r"\$?\s?(\d{1,4}(?:\.\d{1,2})?)(?!\d|\s?%|\s?(?:years?|bottles?|people|guests|months|°))"
_PRICE_RULES = [
    ("range", re.compile(r"\b(?:between|from)\s+" + _N + r"\s*(?:and|to|-|–)\s*" + _N + r"(?:\s*(?:dollars|bucks))?", re.I)),
    ("range", re.compile(r"(?:around\s+)?\$\s?(\d{1,4})\s*(?:to|-|–)\s*\$?\s?(\d{1,4})\b", re.I)),
    # Before "more than", which on its own means the opposite.
    ("max", re.compile(r"(?:\b(?:no|not|never)|n't)\b[^.,;?!$\d]{0,30}?\b(?:more than|over|above)\s+" + _N + r"(?:\s*(?:dollars|bucks))?", re.I)),
    ("max", re.compile(r"\bsub[- ]?\$\s?(\d{1,4})\b", re.I)),
    ("max", re.compile(r"(?:\$\s?(\d{1,4})|\b(\d{1,4})\s*(?:dollars|bucks))\s+(?:or (?:less|under|below)|and under|max(?:imum)?|tops)\b", re.I)),
    ("max", re.compile(r"\b(?:under|below|less than|up to|at most|no more than|max(?:imum)?(?: of)?|within|cheaper than)\s+" + _N + r"(?:\s*(?:dollars|bucks))?", re.I)),
    ("min", re.compile(r"\b(?:over|above|more than|at least|from)\s+\$\s?(\d{1,4})\b", re.I)),
    ("min", re.compile(r"\$\s?(\d{1,4})\s*(?:\+|or more|and up)", re.I)),
    ("about", re.compile(r"\b(?:around|about|roughly|approximately|near)\s+\$\s?(\d{1,4})\b", re.I)),
    ("about", re.compile(r"(?:^|\s)\$\s?(\d{1,4})\b(?:\s+(?:bottle|budget|wine))?", re.I)),
    ("about", re.compile(r"\b(\d{1,4})\s*(?:dollars|bucks)\b", re.I)),
]


# "Good value" without a number: our own cut-off, not a fact from the data.
VALUE_PRICE = 25.0
_VALUE_RE = re.compile(r"\b(?:good value|great value|affordable|inexpensive|cheap|budget[- ]friendly)\b", re.I)


def extract_price(query: str) -> tuple[Optional[float], Optional[float], str]:
    """Return (min, max, query without the price words)."""
    for kind, pattern in _PRICE_RULES:
        m = pattern.search(query)
        if not m:
            continue
        rest = (query[: m.start()] + " " + query[m.end():]).strip()
        a = float(next(g for g in m.groups() if g))
        if kind == "range":
            b = float(m.group(2))
            return min(a, b), max(a, b), rest
        if kind == "max":
            return None, a, rest
        if kind == "min":
            return a, None, rest
        return round(a * 0.75, 2), round(a * 1.25, 2), rest
    if _VALUE_RE.search(query):
        return None, VALUE_PRICE, query
    return None, None, query


# --- Splitting a question into searches ---------------------------------------

_SPLIT_RE = re.compile(r"(\s+and\s+|\s+or\s+|\s+vs\.?\s+|\s+versus\s+|[,;.?!]\s+|\s+plus\s+|\s+with\s+)", re.I)


# "not Chardonnay", "isn't Champagne", "anything but Merlot", "I don't like Malbec"
_AVOID_RE = re.compile(
    r"(?:(?<!why )\bnot|(?<!why do)n't|\bexcept(?: for)?|\bother than|\banything but|\bno|\bwithout|\bavoid|\bhate)\s+"
    r"(?:(?:a|an|any|the|from|in|like|want|really|another|more)\s+){0,3}$"
)


def _matchable(text: str) -> str:
    return normalise(_US_RE.sub("united states", text))


def _ends_unwanted(text: str) -> bool:
    """"a red but not Merlot": a following "or Malbec" is unwanted too."""
    clean = _matchable(text).rstrip()
    last = max(_ENTITY_RE.finditer(clean), key=lambda m: m.end(), default=None)
    return bool(last) and last.end() == len(clean) and bool(_AVOID_RE.search(clean[: last.start()]))


def _read_clause(text: str) -> Search:
    s = Search(text=text.strip())
    clean = _matchable(text)
    for m in _ENTITY_RE.finditer(clean):
        term = m.group(1)
        if _AVOID_RE.search(clean[: m.start()]):
            if term in _VARIETY_TERMS:
                name = _VARIETY_TERMS[term]
                s.avoid |= frozenset(_SAME_GRAPE.get(name, [name]))
            else:
                s.avoid |= {_PLACE_TERMS[term][0] if term in _PLACE_TERMS else _COUNTRY_TERMS[term]}
        elif term in _VARIETY_TERMS:
            for v in _SAME_GRAPE.get(_VARIETY_TERMS[term], [_VARIETY_TERMS[term]]):
                if v not in s.varieties:
                    s.varieties.append(v)
        elif term in _PLACE_TERMS:
            if s.place is None:
                s.place, s.country = _PLACE_TERMS[term]
        elif s.country is None:
            s.country = _COUNTRY_TERMS[term]
    accented = text.lower()
    for style, pattern in _STYLE_RES:
        m = pattern.search(accented) or pattern.search(clean)
        if m and _AVOID_RE.search(normalise(m.string[: m.start()])):
            s.avoid |= {f"style:{style}"}
        elif m:
            s.style = style
            break
    return s


def _names_wine(s: Search) -> bool:
    return bool(s.varieties or s.country or s.place)


def _merge(a: Search, joiner: str, b: Search) -> Search:
    return replace(
        a,
        text=f"{a.text}{joiner}{b.text}".strip(),
        varieties=a.varieties or b.varieties,
        country=a.country or b.country,
        place=a.place or b.place,
        style=a.style or b.style,
        avoid=a.avoid | b.avoid,
    )


def _conflicts(a: Search, b: Search, joiner: str) -> bool:
    """Do two clauses ask for two different wines?"""
    if not _names_wine(b) and not (a.style and b.style):
        return False
    if not _names_wine(a) and not a.style:
        return False
    if a.varieties and b.varieties:
        return a.varieties != b.varieties or a.country != b.country
    if joiner.strip() == "," and b.country and b.country == a.country and not b.varieties:
        return False  # "Rioja, Spain"
    if (a.place or a.country) and (b.place or b.country):
        return True
    if a.style and b.style and (a.style != b.style or re.match(r"(?:one|another)\b", b.text, re.I)):
        return True
    # "Barossa Shiraz ... and explain how it differs from Port"
    return bool(b.varieties and (a.place or a.country)) and joiner.strip().lower() in ("and", "or", "vs", "vs.", "versus", "plus")


def parse_searches(query: str) -> list[Search]:
    price_min, price_max, rest = extract_price(query)
    pieces = _SPLIT_RE.split(rest)
    clauses = [(" ", pieces[0])] + list(zip(pieces[1::2], pieces[2::2]))

    found: list[Search] = []
    joiners: list[str] = []
    for i, (joiner, text) in enumerate(clauses):
        clause = _read_clause(text)
        if joiner.strip().lower() == "or" and _ends_unwanted(clauses[i - 1][1]):
            clause = replace(_read_clause(f"not {text}"), text=text.strip())  # "not Merlot or Malbec"
        if found and not _conflicts(found[-1], clause, joiner):
            found[-1] = _merge(found[-1], joiner, clause)
        else:
            found.append(clause)
            joiners.append(joiner.strip().lower())

    # "Malbec or Merlot from Argentina": the last origin covers the whole list.
    last = found[-1]
    if len(found) > 1 and last.country and re.search(r"\b(?:from|in)\b", last.text, re.I):
        found = [s if s.country else replace(s, country=last.country, place=last.place) for s in found]
    # "California or Oregon Pinot Noir": the grape covers both places.
    if len(found) > 1 and "or" in joiners and last.varieties:
        found = [s if s.varieties else replace(s, varieties=last.varieties) for s in found]

    if len(found) == 1:
        found[0] = replace(found[0], text=query.strip())
    return [replace(s, price_min=price_min, price_max=price_max) for s in found[:MAX_SEARCHES]]


_FILLER = set(
    """a about after all am an and any are as at be best bottle bottles buy can cheap compare could dinner do drink
    drinks enjoy explain find food for from get gift give glass go goes going good great have help how i if in is it
    its just know like looking love make me meal my need nice night of on one open or our pair pairing pairs please
    recommend red reds rose serve should show so some something sparkling special suggest sweet tell than that the
    them there these they this to try two under up us value very want we well what which white whites who why will
    wine wines with would year you your around over between budget dish dollars good value affordable cheap tend flavors less more
    monday tuesday wednesday thursday friday saturday sunday tonight today tomorrow weekend evening lunch having making
    cooking eating homemade party friends family guests also ones maybe really say thanks hi hello isn don doesn""".split()
)


def note_words(search: Search) -> list[str]:
    """The words worth looking for in tasting notes: "sushi", "smoky", "pepper"."""
    text = _ENTITY_RE.sub(" ", normalise(extract_price(search.text)[2]))
    words = [w for w in re.findall(r"[a-z]{3,}", text) if w not in _FILLER]
    return list(dict.fromkeys(words))[:8]


# --- What kind of message is it? ----------------------------------------------

_QUESTION_RE = re.compile(
    r"^\s*(?:so |ok |okay |and |but |hi |hello |please )*"
    r"(?:what(?:'s| is| are| does| do| makes)|why|how(?! about)|when|who|where|explain|define|describe|is it|are there|"
    r"can you explain|(?:the )?difference)\b",
    re.I,
)
_WANTS_WINE_RE = re.compile(
    r"\b(?:recommend|suggest|suggestions?|which (?:wines?|bottles?)|pairs?|pairing|go(?:es)? (?:well )?with|"
    r"should i (?:buy|drink|serve|get|try|order|open)|to try|bottles? (?:for|of|under)|under \$)\b|"
    r"\bwhat(?:'s| is| are)\s+(?:a|an|some|your|the best|good)\s+(?:[\w'-]+\s+){0,5}?(?:wines?|reds?|whites?|rosés?|bottles?)\b(?!\s*\?*\s*$)|"
    r"\bwhat(?:'s| is| are)\s+(?:a|an|some|the best)?\s*(?:good|great|best|nice|cheap|affordable)\b",
    re.I,
)


def is_knowledge_question(query: str) -> bool:
    """"What is tannin?" needs an explanation, not six bottles."""
    return bool(_QUESTION_RE.search(query)) and not _WANTS_WINE_RE.search(query)


_FOLLOW_UP_RE = re.compile(
    r"\b(?:cheaper|less expensive|pricier|more expensive|bolder|lighter|sweeter|drier|fruitier|richer|crisper|"
    r"different (?:region|country|grape|place)|somewhere else|something else|another(?: one)?|other options?|others|"
    r"instead|more like|similar|these|those|them|that one|what about|how about|any more)\b",
    re.I,
)


def is_follow_up(query: str) -> bool:
    return bool(_FOLLOW_UP_RE.search(query))


@dataclass
class Refinement:
    cheaper: bool = False
    pricier: bool = False
    elsewhere: bool = False
    hint: str = ""


_HINTS = {
    "bolder": "full-bodied, bold, rich, concentrated",
    "richer": "full-bodied, bold, rich, concentrated",
    "lighter": "light-bodied, delicate, fresh",
    "crisper": "crisp, high acidity, fresh",
    "sweeter": "sweet, off-dry",
    "drier": "bone dry",
    "fruitier": "fruity, juicy, ripe fruit",
}


def read_refinement(query: str) -> Refinement:
    q = query.lower()
    return Refinement(
        cheaper=bool(re.search(r"\b(?:cheaper|less expensive)\b", q)),
        pricier=bool(re.search(r"\b(?:pricier|more expensive)\b", q)),
        elsewhere=bool(re.search(r"\bdifferent (?:region|country|place)\b|\bsomewhere else\b", q)),
        hint=", ".join(v for k, v in _HINTS.items() if re.search(rf"\b{k}\b", q)),
    )
