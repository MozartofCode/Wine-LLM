"""The reviews belong to the critics who wrote them, so visitors only ever see one short
line of each. Search and the wine guide still read the whole note."""
from __future__ import annotations

import re

MAX_CHARS = 110

# Words that say something about the wine in the glass, not about the winery or the vintage.
TASTE_RE = re.compile(
    r"\b(?:tannins?|tannic|acid\w*|bod(?:y|ied)|crisp|sweet\w*|dry|full|light|rich|smooth|silky|firm|fresh|juicy|tart|"
    r"oak\w*|toast\w*|vanilla|spic\w+|pepper\w*|mineral\w*|herb\w*|floral|flowers?|violets?|rose|tobacco|leather|earth\w*|"
    r"smok\w+|chocolate|mocha|coffee|licorice|honey\w*|butter\w*|nut\w*|almonds?|"
    r"cherr\w+|plums?|berr(?:y|ies)|\w+berr(?:y|ies)|currants?|cassis|apples?|pears?|peach\w*|apricots?|citrus\w*|lemons?|limes?|"
    r"grapefruit|orange|melon|pineapple|mango|tropical|fruit\w*)\b",
    re.IGNORECASE,
)


def taste_words(text: str) -> int:
    return len({m.lower() for m in TASTE_RE.findall(text)})


def excerpt(note: str | None) -> str:
    """The sentence that says most about the taste, and never more than half of the note.

    Always the same one for the same note, so nobody can piece a review together."""
    note = " ".join((note or "").split())
    limit = min(MAX_CHARS, len(note) // 2)

    def cut(sentence: str) -> str:
        if len(sentence) <= limit:
            return sentence
        return sentence[:limit].rsplit(" ", 1)[0].rstrip(" ,;:-–—(") + "…"

    lines = [cut(s) for s in re.split(r"(?<=[.!?])\s+(?=[\"“A-Z])", note)]
    return max(lines, key=taste_words)


def with_excerpts(data):
    """The same answer, with every wine's note cut down to its excerpt."""
    if isinstance(data, list):
        return [with_excerpts(x) for x in data]
    if isinstance(data, dict):
        return {k: excerpt(v) if k == "description" else with_excerpts(v) for k, v in data.items()}
    return data
