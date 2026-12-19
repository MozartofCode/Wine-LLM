# Feature map

Every feature of Vine & Learn, where its code lives, and what to touch to add or remove one. Paths starting with `app/`, `components/`, `lib/` or `content/` are inside `frontend/`.

## The three parts

| Part | What it is | Where |
| --- | --- | --- |
| Website | What people see. Lessons, games and the cellar run here without the server. | `frontend/` (Next.js) |
| API | A small server that searches wines, answers chat questions and stores saved progress. | `API/` (Flask) |
| Database | 111,567 wine reviews, plus saved progress. Only the API can read it. | Supabase, set up by `API/db/` |

Two outside AI services are called by the API only: Groq writes chat answers and the winemaking simulator's note, OpenAI turns a question into numbers for search (optional; without it the API searches by words).

**What works with the API switched off:** the course, glossary, places, review cards, Map Drop, the tasting guide, Tasting Night planning, the cellar, points and badges. **What needs it:** anything that shows real wines (Explore, wine pages, Ask, Guess the Grape, Grape Match, Higher or Lower, Name the grape, food pairing, saved progress).

## The main thing: the daily flight

The site is built around one habit. Each day has a flight of three small parts:

| Part | What counts | Where it is marked |
| --- | --- | --- |
| Learn | Passing a lesson's quick check (2 of 3 right) | `components/learn/lesson-quiz.tsx` |
| Recall | Answering 5 review cards | `components/study/review-session.tsx` |
| Play | Finishing the daily puzzle or any game | `components/blind-guess.tsx` and each game page |

Each of those calls `pourFlight("lesson" | "cards" | "play")` from `lib/flight.ts`. That file also decides what today's three parts are (`flightView`).

What the learner sees:

- **Home** (`app/page.tsx`, `components/flight/home-card.tsx`): one card that fits on one screen. It names the next thing to do, shows how many of the 34 lessons are done, and has one button (Start, Continue, or See your journey) that opens the journey.
- **The journey** (`/journey`, `app/journey/page.tsx`, `components/flight/journey.tsx`): one road. Each day it reads: a lesson, then a stop for five review cards, then a stop for the day's game, then the next lesson. Finished stops have a tick, the one to do has the button, later lessons are locked. Region lessons show their countries' flags. The day's game takes turns between four games (`GAMES` in `lib/flight.ts`). There is no Lessons page and no Play tab; `/learn` sends people to the journey, and `/play` (all games and review decks) is linked under the road.
- **After a lesson, a review or the puzzle**: how the day stands and a button for the next part (`components/flight/flight-status.tsx`).
- **In the menu on every page**: one badge with the days in a row and the level (`components/level-chip.tsx`). It is not a link.

Rules worth knowing before changing it:

- A streak day is any day with a learning activity. A flight needs all three parts and is worth 15 extra points.
- If no cards are due and none are new, the Recall part counts as done, so a flight is never impossible.
- With the course finished, the Learn part asks for a lesson check to retake, a different one each day.
- To change the daily goal, edit `FLIGHT_CARDS` in `lib/progress.ts` or the `parts` list in `flightView`.

## Where a person's progress lives

Everything a person does is one object in their browser, under the key `pour-decisions:progress:v1`. `lib/progress.ts` defines it and is the only file that writes it; `lib/use-progress.ts` lets a page read it.

It holds: today's flight (`flight`) and the days a flight was finished (`flights`), finished lessons (`stamps`), review-card history (`cards`), daily puzzle results (`blind`), best game scores (`highScores`), days played, saved wines, tastings, and Tasting Nights.

Points, levels and badges are never stored. `lib/rewards.ts` works them out from that object each time: 20 points a lesson, 15 a finished flight, 2 a right card, 5 for playing the daily puzzle and 10 more for solving it, 10 for each day played, up to 40 per game. Drinking earns nothing.

Saving to the server is optional. `lib/profile.ts` sends the same object to `/api/profile/*`; `lib/merge-progress.ts` joins two copies when two devices disagree.

## Features

Each row can be removed on its own unless "Needs" says otherwise.

### Learn

| Feature | Page | Main files | Needs |
| --- | --- | --- | --- |
| Home: one card and one button | `/` | `app/page.tsx`, `components/flight/home-card.tsx`, `lib/flight.ts` | The journey |
| The journey | `/journey` | `app/journey/page.tsx`, `components/flight/journey.tsx`, `lib/flight.ts` | Lessons, review cards, games |
| Lessons (34) | `/learn/taste/…`, `/learn/grapes/…`, `/learn/regions/…` | Text in `content/learn/*.ts`; page `app/learn/[track]/[slug]/page.tsx`; steps `components/learn/lesson-steps.tsx`; quiz `components/learn/lesson-quiz.tsx` | |
| How wine is made, with the simulator | `/learn/winemaking` | `content/learn/winemaking.ts`, `components/learn/making-steps.tsx`, `components/learn/wine-simulator.tsx` | Simulator: `/api/simulate` (Groq) |
| Wine history | `/learn/history` | `content/learn/history.ts`, `components/learn/history-timeline.tsx` | |
| Glossary (40 words) | `/learn/glossary`, `/learn/glossary/[term]` | Words in `content/daily/glossary.json`; `components/learn/glossary-list.tsx` | |
| Places (30 regions) | `/learn/places`, `/learn/places/[place]` | `content/play/regions.json`, `lib/learn/library.ts` | |

To add a lesson: add an entry to the right file in `content/learn/`, then add it to a stage in `lib/study/path.ts`. The page, quiz, review cards and badge counts pick it up.

### Play

| Feature | Page | Main files | Needs |
| --- | --- | --- | --- |
| All games and practice | `/play` | `app/play/page.tsx` (the `GAMES` list is the tile menu). Not in the menu; linked under the road on home | |
| Guess the Grape (daily) | `/play`, `/play/blind`, `/today` | `components/blind-guess.tsx`, `API/games/blind.py` | `/api/daily/blind` |
| Grape Match | `/play/grape-match` | `app/play/grape-match/page.tsx`, `components/game-shell.tsx` | `/api/play/grape-match` |
| Higher or Lower | `/play/higher-lower` | `app/play/higher-lower/page.tsx` | `/api/play/random-wines` |
| Map Drop | `/play/map-drop` | `app/play/map-drop/page.tsx`, `components/world-map.tsx` | |
| Name the grape | `/practice/notes` | `components/study/note-practice.tsx` | `/api/practice/note` |
| Review cards | `/practice/review` | `lib/study/cards.ts` (the cards), `lib/study/srs.ts` (when a card returns), `components/study/review-session.tsx` | Lessons, glossary, regions |
| Today in wine | `/today` | `components/today-cards.tsx`, `lib/daily.ts`, `content/daily/*.json` | `/api/wines/of-the-day` for the daily wine |
| Tasting Night | `/night` | `components/night/*`, `lib/night.ts` | |
| Points, levels, badges | Menu, My Cellar | `lib/rewards.ts`, `components/play/badges.tsx`, `components/play/level-card.tsx` | |

To remove a game: delete its folder under `app/play/`, its line in `GAMES`, its link in `components/site-footer.tsx`, and its score row in `components/cellar/progress-tab.tsx`.

### Ask and Explore

| Feature | Page | Main files | Needs |
| --- | --- | --- | --- |
| Ask the wine guide | `/chat` | `components/chat.tsx`; server side `API/rag/` (find wines, build the prompt, write the answer) | `/api/chat` (Groq) |
| Search wines | `/explore` | `app/explore/explore-content.tsx`, `components/wine-card.tsx` | `/api/wines`, `/api/wines/filters` |
| A wine's page | `/wine/[id]` | `app/wine/[id]/` | `/api/wines/<id>` |
| World map | `/map` | `components/world-map.tsx` | `/api/wines/filters` |
| Food pairing | `/pair` | `app/pair/page.tsx` | `/api/chat` |
| Taste quiz | `/quiz` | `app/quiz/page.tsx` | |
| Compare | `/compare` | `app/compare/compare-content.tsx` | `/api/wines/batch` |

The row of tabs above these pages is `components/explore-tools.tsx`.

### Taste and keep

| Feature | Page | Main files | Needs |
| --- | --- | --- | --- |
| Tasting guide | `/taste` | `app/taste/taste-guide.tsx`, `lib/taste-guide.ts` | Wine lookup: `/api/wines` |
| My Cellar: to try, journal, my taste, progress | `/cellar` | `app/cellar/cellar-content.tsx`, `components/cellar/*`, `lib/cellar.ts`, `lib/taste-profile.ts` | |
| Saved progress (nickname and code) | My Cellar, footer | `components/profile/*`, `lib/profile.ts`, `API/profiles/saved.py` | `/api/profile/*`, table `saved_progress` |
| Backup file and transfer link | My Cellar | `components/cellar/backup.tsx` | |

### Around the edges

| Feature | Where |
| --- | --- |
| Menus | `components/nav.tsx` (top and phone bar: Learn, Explore, My Cellar), `components/site-footer.tsx` |
| About, terms, privacy, credits | `app/about`, `app/terms`, `app/privacy`, `app/credits`, shared layout `components/info-page.tsx` |
| Site name and address | `lib/brand.ts`, `lib/site.ts` |
| Colors and fonts | `tailwind.config.ts`, `app/layout.tsx`; button looks in `lib/button-styles.ts`; the glass drawing in `components/glass.tsx` |
| Usage counting | `lib/analytics.ts` (does nothing unless a counter is connected) |
| Near Me (wine bars and groups nearby) | Built but switched off. `app/near/`, `API/places/`. Turn on with `NEXT_PUBLIC_NEAR_ME=1` for the website and `NEAR_ME=1` for the API |

## The API's addresses

All in `API/app.py`.

| Address | Used by |
| --- | --- |
| `POST /api/chat` | Ask, food pairing |
| `GET /api/wines`, `/api/wines/filters`, `/api/wines/<id>`, `/api/wines/batch`, `/api/wines/of-the-day` | Explore, wine pages, map, compare, cellar, Today |
| `GET /api/daily/blind` | Guess the Grape |
| `GET /api/play/random-wines`, `/api/play/grape-match` | Higher or Lower, Grape Match |
| `GET /api/practice/note` | Name the grape |
| `POST /api/simulate` | Winemaking simulator |
| `POST /api/profile`, `/api/profile/load`, `/api/profile/save`, `/api/profile/delete` | Saved progress |
| `GET /api/places`, `/api/geocode`, `/api/communities…` | Near Me (off) |
| `GET /api/health` | Checking the server is up |

## Recipes

**Add a page.** Create `app/<name>/page.tsx`, put `<Nav />` at the top, link it from a menu or from `GAMES`. If it should keep something, add a field to `Progress` in `lib/progress.ts` with a default, so old browsers still load.

**Add a game.** Copy `app/play/map-drop/` (no server needed) or `app/play/higher-lower/` (uses wines). `components/game-shell.tsx` gives the frame, score and replay. Add it to `GAMES`, and to `lib/rewards.ts` if it should earn points.

**Add a badge.** One entry in `BADGES` in `lib/rewards.ts`: a name, how to earn it, a goal, and a function that counts progress.

**Add glossary words, daily facts or regions.** Edit the JSON files in `content/daily/` and `content/play/`. Use only facts you can source.

**Remove a feature.** Delete its page folder and its links (menus, `GAMES`, footer). Run `npm run build` in `frontend/`: it fails on any link or import you missed. Leave its field in `Progress` alone, so saved data still loads.

**Change the look everywhere.** Colors in `tailwind.config.ts`, buttons in `lib/button-styles.ts`.

## Checks before publishing a change

```bash
cd frontend && npx tsc --noEmit && npm run lint && npx vitest run
```

```bash
cd API && venv/bin/python -m pytest -q
```
