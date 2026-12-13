"""Score how well the sommelier's search finds fitting wines (docs/RAG_EVAL.md).

    python scripts/evaluate.py after            # saves docs/benchmarks/eval-after.json
    python scripts/evaluate.py old --filters first-version
    python scripts/evaluate.py meaning --meaning   # calls OpenAI: needs credits

Only the search is scored, not the sentences Groq writes. Nothing here calls an
AI service unless --meaning is given.
"""
import argparse
import json
import os
import re
import sys
import unicodedata

from dotenv import load_dotenv

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
load_dotenv(os.path.join(HERE, "..", ".env"))

import rag.retriever as retriever  # noqa: E402
from rag.embeddings import EmbeddingsUnavailable  # noqa: E402
from rag.query import VOCAB, Search, read_refinement  # noqa: E402

QUESTIONS = os.path.join(HERE, "..", "evaluation", "questions.json")
OUT = os.path.join(HERE, "..", "..", "docs", "benchmarks")


def plain(text) -> str:
    text = unicodedata.normalize("NFKD", str(text or ""))
    return "".join(c for c in text if not unicodedata.combining(c)).lower()


def in_place(wine: dict, place: str) -> bool:
    return place in plain(" | ".join(str(wine.get(k) or "") for k in ("province", "region_1", "region_2", "title")))


def misses(wine: dict, want: dict, shown: list[dict]) -> list[str]:
    """Why this wine is not what was asked for. Empty means it fits."""
    price = wine.get("price")
    prices = sorted(w["price"] for w in shown if w.get("price") is not None)
    checks = {
        "country": "country" not in want or wine["country"] == want["country"],
        "place": "place" not in want or in_place(wine, want["place"]),
        "not_place": "not_place" not in want or not in_place(wine, want["not_place"]),
        "grape": "varieties" not in want or wine["variety"] in want["varieties"],
        "not_grape": wine["variety"] not in want.get("not_varieties", []),
        # A grape the app can't place counts as a miss, not as a pass.
        "style": "style" not in want or retriever.wine_style(wine) == want["style"],
        "price": (price is not None or not {"price_min", "price_max"} & set(want))
        and want.get("price_min", 0) <= (price or 0) <= want.get("price_max", 10**6),
        "cheaper": not want.get("cheaper") or (price is not None and price < prices[len(prices) // 2]),
        "note": all(word in plain(wine["description"]) for word in want.get("note", [])),
    }
    return [name for name, ok in checks.items() if not ok]


def first_version_filters(query: str) -> list[Search]:
    """The filters of commit bdc8d88, before this project: for comparison only."""
    low, price = query.lower(), re.search(r"(?:under|below|less than)\s*\$?(\d+)", query, re.I)
    longest = lambda words: next((w for w in sorted(words, key=len, reverse=True) if w.lower() in low), None)  # noqa: E731
    grape = longest(VOCAB["varieties"])
    return [Search(query, [grape] if grape else [], longest(VOCAB["countries"]), price_max=float(price[1]) if price else None)]


def find(turns: list[str], top_k: int, first_version: bool) -> tuple[list[dict], list[dict]]:
    """The wines chat would get for the last message, and those shown before it."""
    shown: list[dict] = []
    wines: list[dict] = []
    for i, text in enumerate(turns):
        shown = wines
        if first_version:
            wines = retriever.run_searches(first_version_filters(text), top_k)
            continue
        searches, exclude = retriever.plan_chat_searches(text, turns[:i], shown)
        wines = retriever.run_searches(searches, top_k, exclude)
        if read_refinement(text).elsewhere:
            wines = retriever.drop_seen_places(wines, shown)
    return wines, shown


def score(question: dict, wines: list[dict], shown: list[dict]) -> dict:
    wants = question["wants"]
    rows, covered = [], set()
    for wine in wines:
        problems = [misses(wine, want, shown) for want in wants]
        fits = [i for i, p in enumerate(problems) if not p]
        covered.update(fits)
        rows.append({"id": wine["id"], "title": wine["title"], "variety": wine["variety"], "price": wine["price"],
                     "misses": [] if fits else min(problems, key=len)})
    good = sum(not r["misses"] for r in rows)
    return {
        **{k: question[k] for k in ("id", "group", "set")},
        "question": question["turns"][-1],
        "found": len(rows),
        "fit": good,
        "share": good / len(rows) if rows else 0.0,
        "hit": len(covered) == len(wants),  # every wine asked for appears at least once
        "perfect": bool(rows) and good == len(rows) and len(covered) == len(wants),
        "wines": rows,
    }


def summary(rows: list[dict]) -> dict:
    n = len(rows)
    return {"questions": n, "fitting_share": round(sum(r["share"] for r in rows) / n, 3),
            "hit": sum(r["hit"] for r in rows), "perfect": sum(r["perfect"] for r in rows),
            "wines_per_answer": round(sum(r["found"] for r in rows) / n, 1)}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("label")
    parser.add_argument("--top-k", type=int, default=retriever.TOP_K)
    parser.add_argument("--filters", choices=["current", "first-version"], default="current")
    parser.add_argument("--meaning", action="store_true", help="use OpenAI embeddings (costs money)")
    parser.add_argument("--show", choices=["tune", "check", "none"], default="none", help="list the misses of one half")
    args = parser.parse_args()

    if not args.meaning:
        def unavailable(_texts):
            raise EmbeddingsUnavailable("switched off for this test")
        retriever.embed_for_request = unavailable
        retriever.log.setLevel("ERROR")

    with open(QUESTIONS, encoding="utf-8") as f:
        questions = json.load(f)
    results, retries = [], 0
    for question in questions:
        for attempt in range(4):  # speed is measured elsewhere; a timeout here is not a wrong answer
            try:
                results.append(score(question, *find(question["turns"], args.top_k, args.filters == "first-version")))
                break
            except Exception as exc:
                retries += 1
                if attempt == 3:
                    raise SystemExit(f"question {question['id']} kept failing: {exc}")

    groups = sorted({r["group"] for r in results})
    report = {"label": args.label, "search": "meaning" if args.meaning else "words", "filters": args.filters,
              "top_k": args.top_k, "retries": retries, "all": summary(results),
              "tune": summary([r for r in results if r["set"] == "tune"]),
              "check": summary([r for r in results if r["set"] == "check"]),
              "groups": {g: summary([r for r in results if r["group"] == g]) for g in groups}, "results": results}
    with open(os.path.join(OUT, f"eval-{args.label}.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=1, ensure_ascii=False)
    for name in ("all", "tune", "check"):
        print(name, report[name])
    for name, s in report["groups"].items():
        print(f"  {name}", s)
    print("retries after a timeout:", retries)
    for r in results:
        if r["set"] == args.show and not r["perfect"]:
            print(f"\n#{r['id']} {r['question']}  ({r['fit']} of {r['found']})")
            for w in r["wines"]:
                print("   ", "ok " if not w["misses"] else ",".join(w["misses"]), "|", w["title"], "|", w["variety"], "|", w["price"])


if __name__ == "__main__":
    main()
