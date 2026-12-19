# Build log

Phase 2. Each entry says what was built, why, and what was left out. Times are single requests on one laptop, not benchmarks; proper measurement is Phase 4.

## 1. Lesson corrections, security updates, clean-up

**Built.** Corrected wrong or overstated claims in lessons and daily cards (tongue map, Rioja with paella, Egyptian dates, Bordeaux in 1152, vintages on labels, Grand Cru Champagne, Crianza). Updated Next.js; `npm audit --omit=dev` reports 0 vulnerabilities. Removed about 40 unused UI files.

**Why.** People come here to learn, so a wrong fact is the worst bug.

**Left out.** New lessons (sparkling, sweet, fortified and five missing grapes). The repo has no sources for them, and facts are not to be invented.

## 2. Sommelier search

**Built.** The question is read into real filters: grape, country, region, style and price. Two-wine questions run two searches, follow-ups keep the earlier request, and "What is tannin?" is answered without pushing bottles. Added a daily limit on AI calls, limits per visitor, and a word-based search for when embeddings fail.

**Why.** Before, "Italian white, $20 to $40" could return wines that were none of those.

**Left out.** Letting a model read the question: it would add cost and delay to every message.

**Not tested.** Ranking with embeddings. The OpenAI account has no credits, so every live test used the word-based search.

**Database.** Two text-search indexes and their functions: `API/db/migrations/001_text_search.sql`.

## 3. Practice with spaced repetition, and weak spots

**Built.** 199 cards made from the existing lessons and glossary. A right answer moves a card to a longer wait (0, 1, 3, 7, 16, 35, 90 days); a miss sends it back to the start and returns it in the same session. Missed lesson questions join automatically. Topics with the most misses are listed first.

**Why.** Reading a lesson once does not make it stick.

**Left out.** A finer scheduling formula such as SM-2. It needs tuning with real review data, which does not exist yet. No accounts: progress stays in the browser.

**Known limit.** A card missed several times in one session counts each time, so weak-spot numbers are harsh.

## 4. New home, menu and look

**Built.** The home page starts with the next lesson and cards due. Four menu items instead of many: Learn, Practice, Explore, Ask. New type, colors and wine-glass drawings. On phones the menu sits at the bottom.

**Why.** The audit found a pile of features with no obvious first step.

**Left out.** A redesign of every page. Near me, history, winemaking and the games got the new colors and type but keep their layout and emojis.

## 5. Explorer, Compare and wine pages

**Built.** Search by name across the whole catalog. Filters, sorting and page live in the address, so links and the back button work. Compare finds any wine, not just the top 100. When the server is down, pages say so instead of "0 wines" or "not found".

**Fixed along the way.**
- The wine of the day timed out on every request in testing (3 s limit). It now takes about 0.4 s.
- A sort order added in this phase bypassed an index (5.5 s in the database instead of 12 ms). Caught in testing and removed.
- Very deep pages timed out, so the list stops at page 100 (2,400 wines) and suggests adding a filter.

**Left out.** Showing the number of wines per filter option: it would need a count query per option.

## 6. Read a tasting note

**Built.** A real note with grape, place and winery hidden. Judge body, acidity and tannin (or sweetness), then choose between four similar grapes. The answer feeds the review cards. Notes that name another grape or are very short are skipped.

**Why.** It practises the reasoning used in a blind tasting.

**Left out.** Scoring the structure answers. The app only knows what a grape is usually like, not this bottle. Also a climate step: the repo has no source for it.

## Checks

`cd API && venv/bin/pytest -q && venv/bin/ruff check .`

`cd frontend && npm test && npm run typecheck && npm run lint && npm run build`

**Not tested.** Saving places and community submissions: the Supabase secret key in `API/.env` is rejected, so testing used the public read-only key. Real phones and screen readers: only a 375 px browser window was used.

# Phase 3: analytics

**Built.** 13 cookieless Plausible events, defined in [METRICS.md](METRICS.md), and off until a domain is set. The plain script tag was replaced by Plausible's official npm package.

**Why the package.** The script tag would have sent full page addresses, including chat questions, searches and the passport transfer code. The package lets the app clean each address first.

**Why extra events.** Plausible cannot recognise a person across days, so the app itself works out new, activated and returning users and sends only a count.

**Left out.** Events for the other games, food pairing and Near me (page views cover them for now), a consent banner, and a privacy page.

**Checked.** A local recorder showed what the browser sent while using each feature. 12 of 13 events arrived in the first run and `age_confirmed` in the second. Not tested: a real Plausible account.

# Phase 7: grape, region and glossary pages

**Built.** Pages people can find through a search engine, made only from text already in `frontend/content`.

| Page | Count | What changed |
|---|---|---|
| Grapes | 15 of 15 | The lesson is the page. It gained what other lessons say about the grape and links to places and words. |
| Countries | 8 lessons, 11 countries | The lesson is the page. It gained links to its grapes, places and words. |
| Places, like Barolo | 6 of 30 | New, under `/learn/places`, plus one list of all 30. |
| Glossary terms | 6 of 40 | New, under `/learn/glossary`. The full glossary still has all 40. |

Each one has its own title, description, address tag and structured data, and is in the sitemap.

**Why grapes and countries got no second page.** Two pages about Merlot would compete with each other in search, and the second would have nothing new to say.

**The rule for a page.** The course must say at least 3 separate things about it, 75 words or more, beyond its one-line definition. Retellings of the same point count once, and fragments under five words do not count. The code finds these sentences (`frontend/lib/learn/library.ts`) and shows each with its source, so when a lesson changes, the pages follow. A name that gains enough text gets a page by itself.

**Skipped for too little content.**
- 24 places. No text beyond one line: Tokaj, Kakheti, Stellenbosch, Santorini, Bekaa Valley, Canelones, Niagara Peninsula, Sussex. Too little: Rioja, Marlborough, Mosel, Chianti, Barossa Valley, Napa Valley, Willamette Valley, Maipo Valley, Montalcino, Wachau, Hunter Valley, Alsace, Ribera del Duero, Vinho Verde, Sonoma, Priorat.
- 34 terms. Closest to having enough: vintage, finish, lees, malolactic fermentation, phylloxera.

**Site address.** `npm run build` now stops if `NEXT_PUBLIC_SITE_URL` is missing or local, so the sitemap can't point to localhost. To try a production build on your own computer, set `ALLOW_LOCAL_SITE_URL=1`.

**Left out.** New wine facts, and bottles on the place pages: a name nobody has searched for lately can be slow or time out ([load test](LOAD_TEST.md)), so those pages link to the Explorer instead. The first Bordeaux search of the day timed out once in testing; the next ones took about 0.1 s.

**Not tested.** How search engines treat the pages. That needs the live site and Search Console. **TODO** after launch.

**To check by someone with a source.**
- The glossary says "Sec" on sparkling wine means "fairly sweet". It is usually described as only slightly sweet.
- The Cabernet Sauvignon lesson dates the crossing to the 17th century. The exact date isn't known.

# Phase 8: README and system design

**Built.** A README that starts with the pitch, who it is for, a diagram and measured results, and [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) with the decisions, bugs, limits and a plan for growth.

**Removed from the old README** because nothing measured backs them: that the wider embedding text "measurably improves" search, and that the two kinds of vector index find equally good results.

**TODO for Bertan:** live link, screenshot, new demo video, interviews, results and decisions from feedback.

**Not checked.** How GitHub draws the two diagrams. Look at them after pushing.

# Phase 9: ready to deploy

**Built.** [DEPLOY.md](DEPLOY.md), and fixes for what would have gone wrong in public:

- **The website's server counted as one visitor.** Above 120 wine pages a minute, visitors would have seen errors. The two servers now share a secret, and the website gets 1,200.
- **A wrong proxy setting was invisible.** `/api/health` now shows visitors the address the API sees, so it can be checked in a browser.
- **A few slow map searches could block the whole API.** At most 3 run at once, and address searches stop queueing after 3 seconds.
- **A stuck chat answer could hold a thread for minutes.** It now gives up after 30 seconds, with one more try.
- **The server's package list had open version numbers** and lacked the production server. Both fixed, and tested on Python 3.12.

**Left out.** A shared Redis store for limits. One process is enough for a launch, and it would be one more service to run.

**Not deployed.** What was not tested is listed at the end of DEPLOY.md.

# Phase 6: search quality

Done last, because it was planned for after OpenAI credits. It was run on the word search instead, with no AI calls.

**Built.** 40 questions with expected answers, a scoring script, and [RAG_EVAL.md](RAG_EVAL.md). Wines that fit went from 73% to 95%.

**Changed in the search:**

- More ways to name a price. "Don't want to spend more than $50" used to mean *at least* $50.
- "Not Chardonnay", "isn't Champagne" and "I don't like red wine" now work.
- Asking for a red looks only among reds.
- Grapes that reviewers connect with a food come first.
- "Salmon" as a color no longer counts as fish.

**Tried and dropped.** At most three wines of one grape per answer: it lowered the score.

**Also fixed.** Malformed requests got a "server error". They now get a clear refusal.

**Not done.** Anything that needs OpenAI. The list is at the end of RAG_EVAL.md.

**Whole-app check, 13 December 2026.** 35 addresses opened at phone width with the live database: none scrolled sideways and no button lacked a name. Two pages had no main heading, now fixed. Chat was tested with a stand-in answer, so no AI was called. A lesson quiz was clicked through, and the review cards, Grape Match, Explorer and a wine page were looked at on screen.

# Phase 10: one loop, eight pages

**Built.** The plan in [PRODUCT_PLAN.md](PRODUCT_PLAN.md):

- A menu of five: Learn, Play, Ask, Explore, My Cellar.
- My Cellar replaces Passport. Old progress and old transfer links still work.
- Play replaces the Practice page and adds points, 8 levels and badges.
- Learn is one path. Every lesson is on it exactly once, and a test checks that.
- Taste, a guide for a glass in hand, and Tasting Night, a blind tasting on one phone.
- Answers in Ask link to the lessons behind them. Any wine can be saved from any list.

**Decided.** Drinking never earns points, badges for quantity, or streak days. A streak that rewards drinking would be harmful.

**Changed meaning.** Finishing a game now counts as an active day, so `weekly_active` covers a bit more than before.

**Left out.** Label photos, shared ratings, and Tasting Night on several phones. Near Me still works, but its links are hidden.

**Checked, 14 December 2026.** 27 addresses at phone width: none scrolled sideways, no button lacked a name, and each had one main heading. One field lacked a label, now fixed. A tasting and a whole Tasting Night for three people were clicked through. Backup, restore, a broken backup file and an old Passport link were tried. Chat used a stand-in answer, so no AI was called.

**Not checked.** Real phones, real groups, and whether "grippy" or "Often smells of" help a beginner. TODO: watch people use it.

**Choices, not findings.** The three-wine minimum for a taste profile, the point values and the level steps were picked by judgment. Adjust them after watching real use.

# Phase 11: a new name, legal pages and security

**Renamed.** Pour Decisions is now Vine & Learn. Blind Guess is now Guess the Grape, and the sommelier is now the wine guide, because it is an AI and not a trained person. Course certificates became keepsakes that say they are not a professional qualification. Older documents keep the old names. Saved progress still works.

**Added.** Pages for About, Terms, Privacy, and Sources and credits. The age check links to them. The world map's licence asks for credit, which the site had never given.

**Security, found and fixed.**

- A one-letter search, odd characters, huge numbers and deeply nested requests caused server errors.
- Quotes in a grape name could change a database filter. Only public wine data was within reach.
- The API accepted 8 MB requests. The limit is now 64 KB.
- Many API packages had published security problems. All were updated and pinned.
- Public database roles had write permissions they didn't need. Those are gone.
- Pages had no security headers.

**Switched off.** Near me and its form, so the site collects no locations or email addresses.

**Checked, 14 December 2026.** 143 API tests and 61 website tests. No known problems in 56 API packages (OSV) or the website's packages (`npm audit`). The hostile requests were sent again: no server errors. 38 pages at phone and desktop width in the production build: no console errors, no sideways scrolling, one main heading each.

**Not checked.** The new AI instructions with a real AI call, the pages by a lawyer, the name against trademarks, and the app by an outside security tester.

# Phase 12: short excerpts instead of full reviews

**Why.** The reviews belong to WineEnthusiast, and the site showed them in full.

**Changed.** The API sends one line of each review: the sentence that says most about the taste, at most 110 characters and never more than half of the review. It is always the same line, so the pieces can't be put together. Half of the lines are 96 characters or shorter, and a typical line is 39% of its review. The games and note practice use the same lines. The wine guide is told to use its own words.

**Removed.** `API/wine_metadata.csv` from the repo, and review text from the saved outputs of the old notebook. The file stays on Bertan's computer, because imports need it.

**Still true.** Search and the wine guide read full reviews, so search quality is unchanged.

**History cleaned, 14 December 2026.** The review file and the notebook's old outputs were removed from every commit, so all commit IDs changed. A fresh download was checked and holds neither. GitHub still served the file at old commit addresses that day, and one fork has its own copy.

**Not checked.** Whether the games are harder with one line, and whether the AI follows the new instruction.

# Phase 13: no age question, and progress that travels

**Removed.** The age pop-up. Anyone can learn; the tasting guide, Tasting Night and the footer say that tasting is for people of legal drinking age. `age_confirmed` is no longer counted.

**Added.** After a passed lesson, the site offers to save progress: pick a nickname, get a six-word code, and type it on any device. Nothing is asked before that, and "Not now" is remembered. My Cellar can show the code, sign out, or delete the profile.

**Why not a username and password.** Reused passwords are worth stealing, and without an email a forgotten one can't be reset.

**How devices stay in step.** Every save names the version it started from. If another device was first, both copies are merged and nothing is lost. One limit: a wine removed on one device can come back if the other device changed something at the same time. A Tasting Night stays on its own phone, because it holds friends' names.

**Not checked.** Whether people keep their code. TODO: watch `profile_created` and `profile_opened`.

**Closed on 16 December 2026.** Another app shares the Supabase project and its public key, which could still read the full reviews. The public key now gets nothing from the wine app, and the API uses the secret key. Trade-off: that key opens the whole project, so it must never leave the server.

Six first-time name searches hit the database's 8-second limit in the minutes after this change. The same words then worked, as did more than 90 other new searches, 60 of them made ten at a time. The cause was not found. If searches fail after launch, look for code `57014` in the API's log.

# Phase 14: less text, shorter pages

**Why.** Bertan's note on 17 December 2026: too much text on every page.

**Changed.**
- Home: one sentence, what to do next, the ask box, two cards and the course as tiles.
- Lessons: one step at a time with Back and Next, the quiz as the last step. "Show the whole lesson" puts it back on one page. What to do next appears after the last step.
- Learn: only the stage you are on is open.
- Play: games are tiles. The weak-spots box shows only when there is one.
- Explore: on phones the filters sit behind one button. Wine cards are smaller.
- My Cellar: six badges first, nearest to earned; backup is folded away.
- Glossary: words open on tap, on search, and when a lesson links to one.
- Footer: link lists are hidden on phones.

**Measured on a 390 px phone, in words on the page and screens of scrolling, before then after.**

| Page | Words | Screens |
| --- | --- | --- |
| Home | 286 to 183 | 5.4 to 3.6 |
| Learn | 268 to 99 | 5.4 to 1.9 |
| Lesson: how to taste | 354 to 144 | 4.6 to 2.2 |
| Lesson: Merlot | 354 to 210 | 5.3 to 3.3 |
| Play | 268 to 176 | 4.7 to 3.3 |
| Explore | 705 to 654 | 8.4 to 5.1 |
| My Cellar, progress | 377 to 194 | 6.2 to 3.4 |
| Glossary | 979 to 83 | 9.2 to 3.9 |
| Places | 366 to 358 | 6.7 to 5.8 |

**Checked.** 71 website tests, types and lint pass. All 38 pages at 375 and 1280 px: no sideways scroll, no missing labels, no console errors. The new buttons were clicked by script: stages, filters, badges, glossary words, lesson steps, and the saved-profile flow in two browsers.

**Not checked.** Whether people finish more lessons or come back more. TODO: compare `lesson_completed` before and after, once there are visitors.

**Added.** [FEATURES.md](FEATURES.md): every feature, its files, and how to add or remove one.

# Phase 15: the daily flight

**Why.** Bertan's note on 17 December 2026: the main product is the education, done daily, with the other features to the side.

**Added.**
- A daily flight of three parts: pass one lesson check, answer five review cards, finish the daily puzzle or any game. Finishing all three is worth 15 points.
- Home is now today's flight, the streak with this week's days, the level bar, and the course as a path of glasses that fill as lessons are passed.
- After a lesson, a review round or the puzzle, a panel shows how the day stands and offers the next part.
- The streak sits next to the level in the menu on every page.
- Three badges for 1, 7 and 30 finished flights. There are now 20 badges.
- A short review round of five cards for the flight (`/practice/review?flight=1`).

**Changed.** The menu is Today, Lessons, Play, Explore, My Cellar. Ask the wine guide moved under Explore and onto the home tiles. The site's title and description now lead with learning a few minutes a day.

**Kept.** Lessons, review cards and games are the ones that existed. No wine facts were added. Drinking still earns nothing. The streak rule did not change: any learning activity keeps it.

**Stored.** Two new fields in the browser's progress, `flight` and `flights`. Older saved progress loads without them, and two devices merge them.

**Checked.** 83 website tests pass (12 new, for the flight, the week, points, badges, loading old progress and merging). A script played a whole day on a phone-sized screen: lesson, five cards, puzzle, with the streak going from 2 to 3 and the flight recorded. All 38 pages at 375 and 1280 px have no problems.

**Not checked.** Whether a daily flight brings people back. TODO: once there are visitors, compare `flight_finished` with `weekly_returning`. Whether ten minutes is the right size is a guess, not a measurement.

**Simplified on 18 December 2026.** Bertan found the first version of the Today page crowded. It is now one card: the next thing to do, one button, and three glasses for the day's parts. The streak panel, level bar, path of glasses and feature tiles were removed from it. The streak and level stay in the menu, the lessons on the Lessons page, and the other features in the menu.

**One journey, 18 December 2026.** Bertan asked for Today and Lessons to be one thing, a journey from stop to stop. Home is now a single road of lessons: done ones ticked, the next one with the Start button, later ones locked, and flags on the region lessons. The Lessons page is gone (`/learn` redirects to home) and the menu is Learn, Play, Explore, My Cellar. Locking is in the journey only: a lesson's own address still opens, so links from the glossary, wine pages and search engines keep working.

**Removed the same day.** The "Look it up on Wine-Searcher" button on wine pages. The site no longer links to anywhere a wine can be bought. Prices shown are the ones in the 2017 review dataset.

**Prices, 18 December 2026.** Bertan asked for prices as "~$15". Every price outside the games is now rounded (to $5 under $100, $10 under $500, $50 above) and shown with a ~ sign; a wine with no price shows none. They are still the 2017 dataset prices: there is no source of current prices, and looking up 111,567 wines is not possible. The footer and terms still say so. Higher or Lower keeps exact prices, because the game compares them.

**Play folded in, 18 December 2026.** Bertan asked what the difference between Learn and Play was, then chose to merge them. The day's five review cards and its game are now stops on the road, between today's lesson and the next one. The game takes turns each day: Guess the Grape, Map Drop, Grape Match, Higher or Lower. Any game still counts. The menu is Learn, Explore, My Cellar. The page with every game, the review decks and Tasting Night is still at `/play`, linked under the road as "All games". The one-line Today strip was removed, since the road now shows the same thing.

**Home on one screen, 18 December 2026.** Bertan did not like having to scroll on the first page. Home is now one card with the next thing to do, a bar for lessons finished, and one button. The road of lessons moved to its own page, `/journey`, which that button opens. "Back to your journey" links, the course breadcrumbs and `/learn` all go there.
