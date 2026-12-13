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
