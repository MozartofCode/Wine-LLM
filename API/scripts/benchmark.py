"""Time the API's main requests against the configured database.

    python scripts/benchmark.py reads --label before            # no AI calls
    python scripts/benchmark.py vectors --label before          # no AI calls
    python scripts/benchmark.py lookups --label before          # chat without the AI answer
    python scripts/benchmark.py chat --label before             # 30 AI answers, costs money
    python scripts/benchmark.py reads --only explore_name -n 20

Starts the real Flask app on a local port with the visitor limits off, sends
requests one at a time and writes every timing to docs/benchmarks/<label>-<kind>.json.
One at a time on purpose: how it copes with many visitors is a separate test.
"""
from __future__ import annotations

import argparse
import json
import logging
import random
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from werkzeug.serving import make_server  # noqa: E402

import app as api  # noqa: E402
import games.blind as blind  # noqa: E402
import rag.chat as chat  # noqa: E402
import rag.generator as generator  # noqa: E402
import rag.retriever as retriever  # noqa: E402

PORT = 5077
OUT = ROOT.parent / "docs" / "benchmarks"
GRAPES = ["Pinot Noir", "Chardonnay", "Malbec", "Riesling", "Merlot", "Syrah", "Nebbiolo", "Zinfandel", "Gamay", "Viognier"]
COUNTRIES = ["US", "France", "Italy", "Spain", "Portugal", "Chile", "Argentina", "Austria", "Australia", "Germany"]
NAMES = ["ridge", "chateau margaux", "antinori", "penfolds", "barolo", "reserva", "tignanello", "cloudy bay", "estate", "guigal"]

# Ten conversations: a first question, then two follow-ups or related questions.
CHATS = [
    ["A bold red under $20", "Show me something cheaper", "What about a different region?"],
    ["What pairs well with grilled salmon?", "Something lighter", "And a white instead?"],
    ["Italian white, $20 to $40", "Which one has the most acidity?", "Something bolder"],
    ["What is malolactic fermentation?", "Which wines use it?", "What are tannins?"],
    ["Barolo or Brunello for a gift around $60?", "Show me something cheaper", "Why is Barolo aged so long?"],
    ["Something bubbly for a celebration", "Is there a cheaper one?", "What does brut mean?"],
    ["Wine for spicy Thai curry", "Something sweeter", "Anything from Germany?"],
    ["Compare Oregon and Burgundy Pinot Noir", "Pick one under $30", "How should I serve it?"],
    ["An earthy red for mushroom risotto", "Show me something cheaper", "Something from Spain"],
    ["A crisp white for a summer afternoon", "Which is best with oysters?", "What is minerality?"],
]


def percentile(values: list[float], p: float) -> float:
    """Nearest rank, so every reported number is a request that really happened."""
    ordered = sorted(values)
    return ordered[max(0, -(-len(ordered) * p // 100) - 1)] if ordered else float("nan")


def percentile_row(values: list[float]) -> dict:
    return {f"p{p}": round(percentile(values, p)) for p in (50, 95)} | {"max": round(max(values))}


def call(path: str, body: dict | None = None) -> tuple[int, float, dict]:
    request = urllib.request.Request(
        f"http://127.0.0.1:{PORT}{path}",
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json"},
    )
    start = time.perf_counter()
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            status, raw = response.status, response.read()
    except urllib.error.HTTPError as e:
        status, raw = e.code, e.read()
    ms = (time.perf_counter() - start) * 1000
    return status, ms, json.loads(raw or b"{}")


def scenarios() -> dict:
    q = urllib.parse.urlencode
    rnd = random.Random(7)  # the same requests every time, so before and after are comparable
    wine_ids = [rnd.randint(1, 111_567) for _ in range(500)]

    def fresh_puzzle(_i):
        blind._daily_cache.clear()
        return "/api/daily/blind"

    return {
        "one_row (network floor)": lambda i: f"/api/wines/batch?ids={wine_ids[i]}",
        "explore_default": lambda i: f"/api/wines?page={i % 5 + 1}",
        "explore_page_100": lambda i: "/api/wines?page=100&sort=" + ["points_desc", "price_asc", "price_desc"][i % 3],
        "explore_grape": lambda i: "/api/wines?" + q({"variety": GRAPES[i % 10], "page": i // 10 + 1}),
        "explore_country": lambda i: "/api/wines?" + q({"country": COUNTRIES[i % 10], "page": i // 10 + 1}),
        "explore_grapes_country_price": lambda i: "/api/wines?" + q(
            [("variety", GRAPES[i % 10]), ("variety", GRAPES[(i + 3) % 10]), ("country", COUNTRIES[i // 10 % 10]),
             ("price_max", 20 + i % 7 * 10)]),
        "explore_one_country_price": lambda i: "/api/wines?" + q(
            {"country": COUNTRIES[i % 10], "price_min": 10 + i // 10 * 5, "price_max": 30 + i // 10 * 10}),
        "explore_price_sorted": lambda i: "/api/wines?" + q({"price_min": 10 + i % 25, "price_max": 40 + i, "sort": "price_asc"}),
        "explore_name": lambda i: "/api/wines?" + q({"q": NAMES[i % 10], "page": i // 10 + 1}),
        "wine_page": lambda i: f"/api/wines/{wine_ids[i]}",
        "wine_of_the_day": lambda i: "/api/wines/of-the-day",
        "daily_blind_first_visit": fresh_puzzle,
        "daily_blind_remembered": lambda i: "/api/daily/blind",
        "practice_note": lambda i: "/api/practice/note?" + q({"grape": blind.PRACTICE_VARIETIES[i % 15]}),
        "random_wines_12": lambda i: "/api/play/random-wines?count=12",
        "grape_match": lambda i: "/api/play/grape-match",
    }


def run_reads(n: int, only: str | None) -> dict:
    results = {}
    for name, path in scenarios().items():
        if only and only not in name:
            continue
        runs = []
        for i in range(n):
            url = path(i)
            status, ms, _ = call(url)
            runs.append({"path": url, "status": status, "ms": round(ms, 1)})
        ok = [r["ms"] for r in runs if r["status"] == 200]
        results[name] = {"n": n, "errors": n - len(ok), **(percentile_row(ok) if ok else {}), "runs": runs}
        print(f"{name:32} n={n} errors={n - len(ok)} {percentile_row(ok) if ok else ''}", flush=True)
    return results


def run_vectors(n: int) -> dict:
    """The database half of meaning-based search, using stored wine vectors as
    stand-ins for questions, so it needs no embedding service."""
    rnd = random.Random(11)
    ids = [rnd.randint(1, 111_567) for _ in range(n)]
    rows = retriever.get_supabase_client().table("wines").select("id,embedding").in_("id", ids).execute().data
    kinds = {
        "vector_no_filter": lambda i: (None, None, None, 6),
        "vector_50_candidates": lambda i: (None, None, None, 50),
        "vector_country": lambda i: (None, COUNTRIES[i % 10], None, 50),
        "vector_grape_country_price": lambda i: (GRAPES[i % 10], COUNTRIES[i // 10 % 10], 30.0, 50),
        "vector_grape": lambda i: (GRAPES[i % 10], None, None, 50),
        "vector_country_related": lambda i: (None, COUNTRIES[i % 10], None, 50),
    }
    # A real question about Spain sits near Spanish wines, so use one as the stand-in.
    wines = retriever.get_supabase_client().table("wines")
    related = [wines.select("id,embedding").eq("country", COUNTRIES[i % 10]).order("points", desc=True).order("id")
               .range(37 * i, 37 * i).execute().data[0] for i in range(n)]
    results = {}
    for name, kind in kinds.items():
        runs = []
        for i, row in enumerate(related if name == "vector_country_related" else rows):
            variety, country, price, count = kind(i)
            start = time.perf_counter()
            try:
                found = retriever._match(row["embedding"], retriever.Search(text="", country=country, price_max=price), variety, count)
                status = 200
            except Exception as e:
                found, status = [], str(e)[:200]
            runs.append({"status": status, "ms": round((time.perf_counter() - start) * 1000, 1), "found": len(found)})
        ok = [r["ms"] for r in runs if r["status"] == 200]
        short = sum(r["status"] == 200 and r["found"] < retriever.TOP_K for r in runs)
        results[name] = {"n": len(runs), "errors": len(runs) - len(ok), "under_6_wines": short, **percentile_row(ok), "runs": runs}
        print(f"{name:32} n={len(runs)} errors={len(runs) - len(ok)} under_6_wines={short} {percentile_row(ok)}", flush=True)
    return results


def timed(stage: str, spent: dict, fn):
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return fn(*args, **kwargs)
        finally:
            spent[stage] = spent.get(stage, 0) + (time.perf_counter() - start) * 1000
    return wrapper


def run_chat(limit: int, pause: float) -> dict:
    spent: dict = {}
    usage: dict = {}
    retriever.embed_for_request = timed("embedding", spent, retriever.embed_for_request)
    chat.run_searches = timed("search", spent, chat.run_searches)  # includes the embedding call
    chat.get_wines_by_ids = timed("shown_wines", spent, chat.get_wines_by_ids)
    create = generator._client.chat.completions.with_raw_response.create

    def counted(**kwargs):
        raw = create(**kwargs)
        response = raw.parse()
        usage.update(json.loads(response.usage.model_dump_json()))
        usage["retries"] = getattr(raw, "retries_taken", None)
        usage["tokens_left_this_minute"] = raw.headers.get("x-ratelimit-remaining-tokens")
        usage["tokens_per_minute"] = raw.headers.get("x-ratelimit-limit-tokens")
        return response

    generator._client.chat.completions.create = timed("llm", spent, counted)

    runs = []
    for conversation in CHATS:
        messages, shown = [], []
        for question in conversation:
            if len(runs) >= limit:
                break
            messages.append({"role": "user", "content": question})
            spent.clear()
            usage.clear()
            status, ms, data = call("/api/chat", {"messages": messages, "shown_ids": shown})
            run = {"question": question, "turn": len(messages) // 2 + 1, "status": status, "ms": round(ms, 1),
                   "stages": {k: round(v, 1) for k, v in spent.items()}, "usage": dict(usage), "wines": len(data.get("wines", []))}
            runs.append(run)
            print(json.dumps(run), flush=True)
            if status != 200:
                break
            messages.append({"role": "assistant", "content": data["text"]})
            shown = [w["id"] for w in data["wines"]] or shown
            time.sleep(pause)  # stay under the AI provider's tokens-per-minute limit
    ok = [r for r in runs if r["status"] == 200]
    summary = {"total": percentile_row([r["ms"] for r in ok])}
    for stage in ("embedding", "search", "llm"):
        values = [r["stages"][stage] for r in ok if stage in r["stages"]]
        if values:
            summary[stage] = {"n": len(values), **percentile_row(values)}
    tokens = {k: sum(r["usage"].get(k) or 0 for r in ok) / len(ok) for k in ("prompt_tokens", "completion_tokens")}
    print(json.dumps({"errors": len(runs) - len(ok), "n": len(runs), **summary, "mean_tokens": tokens}, indent=1))
    return {"n": len(runs), "errors": len(runs) - len(ok), "summary": summary, "mean_tokens": tokens, "runs": runs}


def run_lookups(rounds: int) -> dict:
    """Everything chat does before the AI starts writing, without the AI."""
    spent: dict = {}
    retriever.embed_for_request = timed("embedding", spent, retriever.embed_for_request)
    chat.run_searches = timed("search", spent, chat.run_searches)
    chat.generate_recommendation = lambda query, history, wines: "No wines named here."
    runs = []
    for round_ in range(rounds):
        for conversation in CHATS:
            messages, shown = [], []
            for question in conversation:
                messages.append({"role": "user", "content": question})
                spent.clear()
                status, ms, data = call("/api/chat", {"messages": messages, "shown_ids": shown})
                wines = [w["id"] for w in data.get("wines", [])]
                runs.append({"round": round_ + 1, "question": question, "status": status, "ms": round(ms, 1),
                             "stages": {k: round(v, 1) for k, v in spent.items()}, "wines": wines})
                messages.append({"role": "assistant", "content": data.get("text", "")})
                shown = wines[:6] or shown
    searched = [r for r in runs if "search" in r["stages"]]  # the rest are "what is..." questions
    ok = [r for r in searched if r["status"] == 200]
    summary = {"n": len(searched), "errors": len(searched) - len(ok), **percentile_row([r["ms"] for r in ok]),
               "embedding": percentile_row([r["stages"]["embedding"] for r in ok])}
    print(json.dumps(summary))
    return {**summary, "runs": runs}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("kind", choices=["reads", "vectors", "lookups", "chat"])
    parser.add_argument("--label", required=True)
    parser.add_argument("-n", type=int, default=50, help="requests per read scenario")
    parser.add_argument("--rounds", type=int, default=3, help="times to repeat the chat lookups")
    parser.add_argument("--only", help="only read scenarios whose name contains this")
    parser.add_argument("--limit", type=int, default=30, help="most chat messages to send")
    parser.add_argument("--pause", type=float, default=12, help="seconds between chat messages")
    args = parser.parse_args()

    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    logging.getLogger("rag.retriever").setLevel(logging.ERROR)
    api.limiter.enabled = False
    server = make_server("127.0.0.1", PORT, api.app, threaded=True)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    call("/api/wines/batch?ids=1")  # open the database connection before timing

    started = datetime.now(timezone.utc).isoformat(timespec="seconds")
    if args.kind == "reads":
        results = run_reads(args.n, args.only)
    elif args.kind == "vectors":
        results = run_vectors(args.n)
    elif args.kind == "lookups":
        results = run_lookups(args.rounds)
    else:
        results = run_chat(args.limit, args.pause)
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{args.label}-{args.kind}.json"
    path.write_text(json.dumps({"started": started, "results": results}, indent=1) + "\n")
    print(f"saved {path}")


if __name__ == "__main__":
    main()
