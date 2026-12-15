# Pour Decisions

**Get good at wine, one glass at a time: short lessons, quick games, a tasting guide, a cellar of your own, and a sommelier that only recommends from 111,567 real reviews. Free, no account.**

- **Live site:** TODO, not launched yet
- **Screenshot:** TODO
- **Older demo:** [docs/demo.mp4](docs/demo.mp4) was recorded before the redesign. TODO: record a new one

## Who it's for

- **College students of legal drinking age** who are new to wine and want a good bottle on a small budget, quick games, and a night with friends.
- **Enthusiasts** who want to taste with more attention, keep notes, and remember what they learn.

One loop holds it together: learn something, play with it, taste it, save it. The reasoning is in the [product plan](docs/PRODUCT_PLAN.md).

## How it works

```mermaid
flowchart LR
    visitor["Browser<br/>progress saved here"] --> next["Next.js website"]
    visitor --> api["Flask API"]
    next --> api
    api --> db[("Supabase Postgres<br/>wines, text search, vectors")]
    api --> openai["OpenAI<br/>question to vector"]
    api --> groq["Groq<br/>writes the answer"]
```

A chat question is read by plain code into filters: grape, country, style and price. The database finds wines that fit, and the language model may recommend only those. If the meaning-based search is unavailable, a word search takes over. That is the case today, because the OpenAI account has no credits.

The decisions, the bugs and the plan for growth are in **[docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md)**.

## Results

Measured on a laptop against the live cloud database, with simulated visitors. There are no real users yet.

| | Before | After | Details |
|---|---|---|---|
| Recommended wines that fit the question | 73% | 95% | [Search quality](docs/RAG_EVAL.md) |
| Failed requests, 25 visitors at once | 16 of 388 | 0 of 487 | [Load test](docs/LOAD_TEST.md) |
| Failed requests, 50 visitors at once | 54 of 611 | 2 of 806 | [Load test](docs/LOAD_TEST.md) |
| Country and price filter, one visitor, slow end (p95) | 2,056 ms | 134 ms | [Performance](docs/PERFORMANCE.md) |
| Chat's wine lookups, run at the same time, typical (p50) | 233 ms | 148 ms | [Performance](docs/PERFORMANCE.md) |

- **Still slow:** with 50 visitors at once, wine pages take about 8 seconds.
- **How quality was scored:** 40 hand-written questions, using the word search. That is a small test. Meaning-based search is not measured yet.

## What's in it

| Area | What you can do |
|---|---|
| **Learn** (`/learn`) | One path in six stages: 31 short lessons, each with a short check, plus a winemaking simulator, a history timeline and a glossary |
| **Play** (`/play`) | A daily blind guess, three games, 199 review cards that return after growing gaps, and points, levels and badges |
| **Ask** (`/chat`) | Describe a meal, an occasion or your own taste. Save the bottles you like, and open the lesson behind the answer |
| **Explore** (`/explore`) | Search all wines by name, grape, country and price, with a world map, food pairing, a taste quiz and a side-by-side comparison |
| **My Cellar** (`/cellar`) | Wines to try, a tasting journal, what your favorites have in common, your progress, and a backup file |
| **Taste** (`/taste`) | A guide to use with a glass in hand: look, smell, sip, decide |
| **Tasting Night** (`/night`) | A blind tasting for friends on one shared phone, from shopping list to winner |

Points come only from learning. Drinking never earns points or keeps a streak going.

A page for nearby wine bars and shops (`/near`) exists, but its links are hidden until `NEXT_PUBLIC_NEAR_ME=1` is set.

## Run it on your computer

**You need:** Python 3.9 or newer, Node.js, a free [Groq key](https://console.groq.com/keys), an [OpenAI key](https://platform.openai.com/account/api-keys) with credits (used only to turn text into vectors), and a [Supabase](https://supabase.com) project.

**1. Database.** In the Supabase SQL editor, run `API/db/schema.sql`, then `API/db/migrations/001_text_search.sql`. The other migrations are already part of the schema file.

**2. API.**

```bash
cd API && python3 -m venv venv && venv/bin/pip install -r requirements-dev.txt && cp .env.example .env
```

Fill in `API/.env`. Then load the wines. This empties the wine table first, and OpenAI charges for it:

```bash
venv/bin/python scripts/ingest.py
```

Build the vector index with the commands at the bottom of `schema.sql`, then start the API on port 5001:

```bash
venv/bin/python app.py
```

After a later import, restart the API, because it keeps answers in memory for up to a day.

**3. Website**, on port 3000:

```bash
cd frontend && npm install && cp .env.example .env.local && npm run dev
```

A production build (`npm run build`) needs `NEXT_PUBLIC_SITE_URL` set to the site's public https address. To try one on your own computer, use `ALLOW_LOCAL_SITE_URL=1 npm run build`.

All settings are explained in [`API/.env.example`](API/.env.example) and [`frontend/.env.example`](frontend/.env.example).

**Checks:**

```bash
cd API && venv/bin/pytest -q && venv/bin/ruff check .
```

```bash
cd frontend && npm test && npm run typecheck && npm run lint
```

## Documents

- [Product plan](docs/PRODUCT_PLAN.md): the pages, who they are for, and what was decided
- [System design](docs/SYSTEM_DESIGN.md): how it works and why
- [Baseline](docs/BASELINE.md), [performance fixes](docs/PERFORMANCE.md), [load test](docs/LOAD_TEST.md) and [search quality](docs/RAG_EVAL.md): what was measured
- [Deployment guide](docs/DEPLOY.md): how to put it online, what it costs, and what is left to decide
- [Metrics](docs/METRICS.md): how we will know whether it helps people
- [Product audit](docs/PRODUCT_AUDIT.md) and [build log](docs/BUILD_LOG.md): what was built, left out, and why

## Product notes: TODO

To be filled in by Bertan after launch:

- [ ] **User interviews:** who was interviewed, what they said, what was surprising
- [ ] **Results:** activation, returning users and lessons per user, as defined in [docs/METRICS.md](docs/METRICS.md)
- [ ] **Decisions from feedback:** what changed, what was dropped, and why

## Data

Wine reviews, scores and prices come from the Kaggle [wine-reviews dataset](https://www.kaggle.com/datasets/zynicide/wine-reviews), collected from WineEnthusiast in 2017. Copies of it are listed as CC BY-NC-SA 4.0. Whether this site may use it has to be settled before launch. Map data © OpenStreetMap contributors.

## Contact

**Author**: Bertan Berker
📧 Email: bb6363@rit.edu
💻 GitHub: [MozartofCode](https://github.com/MozartofCode)

**Author**: Jacob Sakelarios
📧 Email:
💻 GitHub:
