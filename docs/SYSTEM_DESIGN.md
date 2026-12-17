# System design

Vine & Learn is a free, educational web app for learning wine. It has short lessons, games and review cards, a tasting guide, a personal cellar, and a searchable catalogue of 111,567 reviewed wines with a wine guide that recommends only from that catalogue.

**Status, December 2026:** not live yet. All measurements come from a laptop running the app against the real cloud database. Nothing here describes real users.

## Architecture

```mermaid
flowchart TB
    visitor["Visitor's browser<br/>progress kept here"]
    next["Next.js website<br/>lessons built in advance, wine pages made on request"]
    api["Flask API<br/>reads the question, finds wines, limits use, remembers answers"]
    db[("Supabase Postgres<br/>111,567 wines, text search, vectors")]
    openai["OpenAI<br/>turns a question into a vector"]
    groq["Groq<br/>writes the chat answer"]
    osm["OpenStreetMap services<br/>nearby places, switched off"]

    visitor --> next
    visitor --> api
    next --> api
    api --> db
    api --> openai
    api --> groq
    api --> osm
```

### What happens when someone asks the wine guide

1. **Check.** Only user and assistant text gets through. Questions stop at 600 characters and only the last 8 earlier messages are used. Each visitor gets 10 messages a minute and 100 a day, and everyone together shares 1,000 AI requests a day.
2. **Understand.** Plain code, not a model, reads the grape, country, place, style and price. "A Rioja and a Chablis" becomes two searches. "Something cheaper" keeps the earlier request. "Not Chardonnay" leaves it out. "What is tannin?" skips the wine search.
3. **Find.** OpenAI turns the question into 256 numbers, and the database finds wines whose notes are closest in meaning and fit the filters. If OpenAI is unavailable, the app looks for the question's own words in the notes instead. It also prefers grapes that reviewers often mention with those words, such as Zinfandel with ribs.
4. **Write.** Groq gets up to 6 wines and the instruction to recommend only from them, or to say that nothing fits.
5. **Show.** The page shows cards for the wines the answer names.

**Today, step 3 always uses the word search.** The OpenAI account has no credits, so the meaning-based search is built and its database half is tested, but it has never answered a real question in the current version.

## Security

| Risk | What stops it |
|---|---|
| Database injection | No SQL is built from what people type. Grapes and countries must be on a fixed list, and search words are stripped to letters and numbers |
| Someone changing the data | Only the API gets in, with a secret key kept on its server. The public key can neither read nor change the wine app's data. The price: a stolen secret key opens the whole Supabase project |
| Reading other people's saved progress | The table is closed to everyone. The four database functions behind it each need the hash of a six-word code (about 54 bits), so profiles can't be listed or guessed. No emails or passwords exist, and errors are logged without contents |
| Filling the database with profiles | 10 new profiles an hour per visitor, 600 KB each, and none at all once the table reaches 60 MB |
| Scripts injected into pages | React escapes text, and a Content Security Policy limits which servers a page may load from or talk to |
| The site shown inside another one | Framing is refused |
| Oversized or malformed requests | Bodies stop at 64 KB. Wrong types, huge numbers and deep nesting get a clear refusal |
| Running up the AI bill | Limits per visitor, one daily limit for everyone, and a spending limit at Groq, which the owner has to set |
| Tricking the AI | Only user and assistant text gets through, answers are shown as text, and the AI has no tools and no access to private data. It can still be talked into saying odd things |
| Leaked keys | Keys live only in ignored files. The git history was searched and none were found |

**Known gaps.** The policy allows inline scripts, because Next.js needs them for pages built in advance. Limits are kept in memory and start again after a restart. No outside security tester has looked at the app.

## Key decisions

| Decision | Why | What it costs |
|---|---|---|
| **Progress stays in the browser, with an optional saved copy** | Learners can start at once. Saving uses a nickname and a generated code, because passwords get reused and stolen, and resetting one needs an email | A lost code can't be recovered, except on a device that still has it. Without saving, clearing the browser loses progress. Moving to another device takes a transfer link, and My Cellar offers a backup file |
| **Points and badges are calculated, never stored** | They can't drift from the progress behind them, and old progress counted at once | Changing the rules changes everyone's level |
| **Tasting Night runs on one shared phone** | No server, no room codes, and guests' names never leave the device | Guests wait their turn |
| **One Postgres database for everything** | Filters, text search and vectors work in one query, with one service to run and pay for | Vector search competes with the rest for the same small machine |
| **Code reads the filters, not a model** | No extra cost or waiting per message, and it can be tested | It only understands the words it was taught |
| **Price is a hard limit, place and style are not** | A $60 wine is a wrong answer to "under $20". A nearby region may still help | Some answers include a wine from outside the requested place |
| **256 numbers per wine, not 768** | 768 took the database past 2 GB. At 256 it is 352 MB, inside the 500 MB plan | Probably some loss of search quality, not measured |
| **IVFFlat vector index, not HNSW** | HNSW kept running out of time while being built on this plan | Search quality of the two was not compared |
| **Exact search when at most 7,000 wines fit the filters** | The index missed most matches for small groups (bug 2) | Bigger groups, such as France, still use the index and can time out |
| **Answers kept in the API's memory, no Redis** | The catalogue only changes on import, and there is nothing extra to run | Each process has its own copy. Restart after an import |
| **Lessons are files in the code, no CMS** | Every change is reviewed, checked by tests, and served as a ready-made page | Editing a lesson needs a developer |

## What broke, and why

### 1. The search function ignored its own index

**Seen:** every meaning-based search took 33 seconds.

**Cause:** the first `match_wines` was a plain SQL function that took its row limit as a parameter. Postgres did not merge such a function into the query around it. Planned on its own, it never used the vector index and compared the question with all 111,567 wines.

**Fix:** a `plpgsql` function that builds the query with the limit written in, so the database sees a query it can match to the index. It then took about 70 to 150 ms. These numbers come from the commit that made the fix (`179b313`). The raw timings were not kept.

### 2. Filters threw away nearly everything

**Seen:** a search for Austria could return 1 wine although there are 2,535, and 11 of 50 searches with one country timed out.

**Cause:** the vector index finds the closest wines from everywhere first, and only then drops the wrong countries.

**Fix:** count the wines that fit first. If there are at most 7,000, compare the question with all of them. In the hard test, failures went from 19 of 100 to 17 of 300. Most of the rest are France, Italy, Pinot Noir and Chardonnay, which are over the ceiling.

**Tried and undone:** a ceiling of 20,000 wines, and a mix of both methods. The mix won a side-by-side test only because each method warmed up the data for the next.

### 3. A reused plan undid a fix

**Seen:** a new index made country and price searches fast, and the problem looked solved. The load test then showed 48 failures in exactly those searches.

**Cause:** the database's web layer keeps query plans. After a few uses, Postgres may switch to one general plan for every country. For the US that plan took 14.7 s, against 0.4 s for a plan made for the US.

**Fix:** one database setting, so each query is planned for its own values. In a sweep of 160 filter combinations, 5 failed before. Afterwards none did, in three rounds.

**Lesson:** a benchmark that repeats a few requests can miss what varied traffic finds.

### 4. Visitors shared one connection

**Seen:** "Resource temporarily unavailable", only with many visitors at once.

**Cause:** the database library sent everything over one HTTP/2 connection, which is not safe when several threads use it.

**Fix:** a pool where each request in progress has its own connection. In a separate check of 800 lookups, 37 failed before and none after.

### 5. "Sushi" meant American wine

**Seen:** asking about sushi or mushrooms returned only US wines.

**Cause:** the filter looked for "US" anywhere in the text, and found it in s**us**hi and m**us**hroom.

**Fix:** match whole words, and rebuild the reader with tests.

### 6. "Salmon" found rosé

**Seen:** asking for a wine with salmon returned six rosés.

**Cause:** about half of the 383 notes that say "salmon" describe a color.

**Fix:** ignore the word when it means the color. The question now returns Pinot Noir.

## What was measured

| Question | Result | Details |
|---|---|---|
| How many visitors at once? | 25 work well: 0 of 487 requests failed, slowest 1.2 s | [Load test](LOAD_TEST.md) |
| And beyond that? | At 50, 2 of 806 failed, but wine pages take about 8 s | [Load test](LOAD_TEST.md) |
| Country and price filter | Slow end (p95) from 2,056 to 134 ms | [Performance](PERFORMANCE.md) |
| How long does a chat answer take? | 1.7 s typical, 3.8 s at the slow end, measured before the speed fixes and with word search | [Baseline](BASELINE.md) |
| What does chat cost? | About $0.51 per 1,000 messages on Groq's paid prices, without embeddings | [Baseline](BASELINE.md) |
| Do the recommended wines fit the question? | 95% do, up from 73%, over 40 hand-written questions with word search | [Search quality](RAG_EVAL.md) |

## Growing 10 and 100 times

The starting point is 25 visitors at once, about 6 requests a second in the load test. **Everything in this section is a plan. Sizes and times marked "about" are estimates.**

### 10 times: about 250 visitors, 60 requests a second

Wine pages would give out first, then chat.

1. **Work out similar wines once and store them.** Today the database searches again for every wine that isn't in memory. Four ids for each wine need about 10 to 15 MB. At 195 ms per search, filling the table takes about 6 hours, once per import.
2. **Let the website keep finished wine pages.** They are made again on every visit now, although a wine never changes between imports.
3. **Run several API servers next to the database**, and keep rate limits in a shared store such as Redis. Limits are now counted in each process, so two processes allow twice as much, including the daily AI limit.
4. **Pay for Groq and a larger database.** Groq's free limit is about 6 messages a minute for everyone together. The 1,000 AI requests a day would also need raising, which raises the highest possible bill.
5. **Show the chat answer while it is being written.** It won't finish sooner, but the wait feels shorter.

### 100 times: about 2,500 visitors, 600 requests a second

The catalogue is small and read-only, which makes this easier than it sounds.

1. **Serve common pages and searches from a CDN**, a network of servers close to visitors. Most requests would then never reach the API.
2. **Take meaning-based search out of the database.** All vectors together are about 114 MB, so each API server could hold them in memory and compare against every wine. That would also end the trade-off in bug 2. It needs testing first.
3. **Copy the database.** Read-only copies need no special care when nobody writes.
4. **Treat chat as the main cost.** Reuse answers to common questions, queue messages at busy times, and set a budget per day instead of a number of requests.
5. **Replace the free map services.** The public OpenStreetMap servers are meant for light use.

## Limitations

- **No real users yet.** The load test guesses how people click. Its short lists of searches repeat more than real ones might.
- **Recommendation quality rests on a small test** of 40 questions by one author. Meaning-based search is unmeasured, and off until OpenAI has credits.
- **The data is from 2017.** Prices and vintages are out of date. The site says so.
- **The dataset's licence is unresolved.** Copies of it are listed as CC BY-NC-SA 4.0, which means non-commercial use, with credit. This needs a decision before any ads, affiliate links or paid features.
- **Nobody qualified in wine has reviewed the lessons.**
- **One region, one database, no backup service.** If Supabase stops, lessons still work, but search, wine pages and wine recommendations don't. Free projects also pause when unused, which has already happened once.
- **Limits are per internet address.** People behind one network share a limit. They also live in memory, so the daily AI limit starts again after a restart.
- **A model can still be wrong.** It is told to use only the wines it is given, and the page shows those wines from the database. Nothing checks its sentences.
- **Community submissions can include an email address.** The form is switched off. The address is hidden from the public, and has to be deleted by hand after review.

## To add after launch

**TODO, to be filled in by Bertan:**
- What interviews with learners showed, and what changed because of it
- Real numbers for activation, returning users and lessons per user, as defined in [METRICS.md](METRICS.md)
- The real mix of pages, to repeat the load test with
