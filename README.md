# Vine & Learn

**A free website for learning about wine: short lessons, quick games, a tasting guide, a journal of your own, and a wine guide that only recommends from 111,567 reviewed wines.**

It is educational and informational only. Nothing is sold, no money changes hands, there are no ads, and no email or password is needed.

![A tour of the site: home, the course, games, search, the map and the cellar](docs/media/tour.gif)

**Live site:** TODO, not launched yet

## Who it's for

- **Beginners**, such as college students, who want to understand wine without feeling silly.
- **Enthusiasts** who want to taste with more attention, keep notes, and remember what they learn.

The main thing is a daily flight: one short lesson, five review cards and a quick game, about ten minutes. It keeps a streak, gives points and badges, and moves you along one path through 34 lessons. Everything else (the wine guide, search, the tasting guide, Tasting Night, the cellar) is there for when you want more. The reasoning is in the [product plan](docs/PRODUCT_PLAN.md). Every feature and the files behind it are listed in the [feature map](docs/FEATURES.md).

## See it work

| Taste with the guide | Host a Tasting Night |
|---|---|
| <img src="docs/media/taste.gif" width="300" alt="Looking, smelling, sipping and rating a Syrah on a phone"> | <img src="docs/media/night.gif" width="300" alt="Two players guessing three hidden bottles on one phone"> |

**Search every wine, then open its page**

![Searching for Barolo and opening a wine](docs/media/explore.gif)

## Every page

| | |
|---|---|
| **Home**<br><img src="docs/media/home.png" alt="Home"> | **Learn: the whole course**<br><img src="docs/media/learn.png" alt="Learn: the whole course"> |
| **A grape lesson**<br><img src="docs/media/lesson.png" alt="A grape lesson"> | **Play**<br><img src="docs/media/play.png" alt="Play"> |
| **Ask the wine guide**<br><img src="docs/media/ask.png" alt="Ask the wine guide"> | **Explore**<br><img src="docs/media/explore.png" alt="Explore"> |
| **World map**<br><img src="docs/media/map.png" alt="World map"> | **A wine's page**<br><img src="docs/media/wine.png" alt="A wine's page"> |
| **Food pairing**<br><img src="docs/media/pair.png" alt="Food pairing"> | **My Cellar**<br><img src="docs/media/cellar.png" alt="My Cellar"> |
| **What your favorites have in common**<br><img src="docs/media/taste-profile.png" alt="What your favorites have in common"> | **Tasting guide**<br><img src="docs/media/taste.png" alt="Tasting guide"> |
| **Tasting Night**<br><img src="docs/media/night.png" alt="Tasting Night"> | **How wine is made**<br><img src="docs/media/winemaking.png" alt="How wine is made"> |
| **Glossary**<br><img src="docs/media/glossary.png" alt="Glossary"> | **About**<br><img src="docs/media/about.png" alt="About"> |

**On a phone**

<p>
  <img src="docs/media/phone-home.png" width="200" alt="Home on a phone">
  <img src="docs/media/phone-learn.png" width="200" alt="Learn on a phone">
  <img src="docs/media/phone-play.png" width="200" alt="Play on a phone">
  <img src="docs/media/phone-cellar.png" width="200" alt="Cellar on a phone">
</p>

The pictures show the real site and real wines from the catalogue. The cellar, the notes and the players are made up for the demo. The wine guide is shown without an answer, because no AI was called while recording.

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
| **Play** (`/play`) | A daily grape puzzle, three games, 199 review cards that return after growing gaps, and points, levels and badges |
| **Ask** (`/chat`) | Describe a meal, an occasion or your own taste. Save the bottles you like, and open the lesson behind the answer |
| **Explore** (`/explore`) | Search all wines by name, grape, country and price, with a world map, food pairing, a taste quiz and a side-by-side comparison |
| **My Cellar** (`/cellar`) | Wines to try, a tasting journal, what your favorites have in common, your progress, and a backup file |
| **Taste** (`/taste`) | A guide to use with a glass in hand: look, smell, sip, decide |
| **Tasting Night** (`/night`) | A blind tasting for friends on one shared phone, from shopping list to winner |

Points come only from learning. Drinking never earns points or keeps a streak going.

A page for nearby wine bars and shops (`/near`) is switched off. It needs `NEXT_PUBLIC_NEAR_ME=1` in the website and `NEAR_ME=1` in the API.

## Privacy, terms and safety

- **Pages:** [About](frontend/app/about/page.tsx), [Terms of use](frontend/app/terms/page.tsx), [Privacy](frontend/app/privacy/page.tsx), and [Sources and credits](frontend/app/credits/page.tsx). They are written in plain language and have not been checked by a lawyer.
- **Your data:** no email, no password and no cookies. Progress, notes and saved wines stay in the visitor's browser. Anyone who wants them on another device can pick a nickname and get a six-word save code. Only a hash of the code is stored. Questions to the wine guide go to Groq, which runs the AI.
- **Security:** input checks and size limits on every request, limits per visitor and per day for the AI, strict browser rules about what a page may load, and a database that only the API can open. The details are in the [system design](docs/SYSTEM_DESIGN.md#security).

## Run it on your computer

**You need:** Python 3.12, Node.js, a free [Groq key](https://console.groq.com/keys), an [OpenAI key](https://platform.openai.com/account/api-keys) with credits (used only to turn text into vectors), and a [Supabase](https://supabase.com) project.

**1. Database.** In the Supabase SQL editor, run `API/db/schema.sql`, then `API/db/migrations/001_text_search.sql`. The other migrations are already part of the schema file.

**2. API.**

```bash
cd API && python3.12 -m venv venv && venv/bin/pip install -r requirements-dev.txt && cp .env.example .env
```

Fill in `API/.env`. The reviews are not in this repo, because the text belongs to WineEnthusiast. Download `winemag-data-130k-v2.csv` from [Kaggle](https://www.kaggle.com/datasets/zynicide/wine-reviews) and save it as `API/wine_metadata.csv`. Then load the wines. This empties the wine table first, and OpenAI charges for it:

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

A production build (`npm run build`) needs `NEXT_PUBLIC_SITE_URL`, the site's public https address, and `NEXT_PUBLIC_CONTACT_EMAIL`, an address that visitors will see. To try one on your own computer, use `ALLOW_LOCAL_SITE_URL=1 npm run build`.

All settings are explained in [`API/.env.example`](API/.env.example) and [`frontend/.env.example`](frontend/.env.example).

To update the API's packages, edit `API/requirements.in`. The command is written at its top.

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

Wine reviews, scores and prices come from the Kaggle [wine-reviews dataset](https://www.kaggle.com/datasets/zynicide/wine-reviews), collected from WineEnthusiast in 2017. It is listed as [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The site shows one short line of each review, with credit, and never the full text. The search and the wine guide read the full reviews. The world map is adapted from Simple World Map by Al MacDonald, edited by Fritz Lekschas, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## Contact

**Author**: Bertan Berker
📧 Email: bb6363@rit.edu
💻 GitHub: [MozartofCode](https://github.com/MozartofCode)

**Author**: Jacob Sakelarios
📧 Email:
💻 GitHub:
