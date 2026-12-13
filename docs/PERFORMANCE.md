# Performance fixes: before and after

Measured on 13 December 2026 with `API/scripts/benchmark.py`, the same way as the [baseline](BASELINE.md): a laptop, the live database, one request at a time. Raw timings are in [benchmarks/](benchmarks/).

**Read small differences with care.** The database runs on a small shared plan, and its own speed swings a lot. Two similar lookups, both fully in memory, took 14 ms and 463 ms. So each "before" was measured again right before its fix, and the failure counts say more than a few milliseconds do.

| Fix | Before | After | Kept? |
|---|---|---|---|
| 1. Explorer, one country and a price range | 2 of 50 failed, p95 2,056 ms | 0 of 50 failed, p95 134 ms, **but see the correction below** | Yes |
| 2. Smarter search, question unrelated to the filter | 19 of 100 failed | 17 of 300 failed | Yes |
| 3a. Chat lookups: stop asking a service that refuses | p50 331 ms | p50 222 ms | Yes |
| 3b. Chat lookups: run them at the same time | p50 233 ms | p50 148 ms | Yes |

## 1. Explorer: country and price

**Changed**
- One new index holds country, score, id, price and grape, so sorting and counting no longer open the wine table. The price index now also holds the wine id.
- The API sends a single country or grape as an exact match. With the index alone, 2 of 50 requests still failed. A list, even a list of one, stopped the database reading the index in order.
- The grape was added after a final check found a 2.7 s request for two grapes, one country and a price.

| Request (50 each) | Before: p50 / p95 / slowest | After: p50 / p95 / slowest |
|---|---|---|
| One country and price | 160 / 2,056 / 2,136 ms, **2 failed** | 87 / 134 / 199 ms, 0 failed |
| Two grapes, country and price | 109 / 928 / 1,743 ms | 95 / 227 / 296 ms |
| One country | 87 / 804 / 1,272 ms | 89 / 125 / 142 ms |
| One grape | 83 / 810 / 997 ms | 92 / 139 / 264 ms |

Counting US wines from $10 to $30 read 14,828 blocks before and 251 after. That number doesn't depend on how busy the database is.

**Correction, found in the load test:** this fix was only partial. Requests with a country, a lowest and a highest price could still time out, because the database sometimes reused a general plan that ignored the new index. In a sweep of 160 combinations, 5 failed. A database setting fixed that: none failed in the same sweep, run three times. See [LOAD_TEST.md](LOAD_TEST.md).

Cost: the database was 345 MB before and 352 MB after, on a 500 MB plan.

## 2. Smarter search with a filter

**Changed**
- When at most 7,000 wines fit the filters, the database compares the question with all of them. This also covers single grapes, which failed as often as countries.
- If the search still fails or finds nothing, chat uses word search instead of showing an error.

Chat doesn't use this search yet, because the OpenAI account has no credits. Stored wine vectors stood in for questions.

| Search | Before (50 each) | After (150 each) |
|---|---|---|
| Country, unrelated question | 7 failed, 9 found under 6 wines, p50 747 ms | 12 failed, 0 under 6, p50 297 ms |
| Grape, unrelated question | 12 failed, 2 under 6, p50 664 ms | 5 failed, 7 under 6, p50 139 ms |
| Country, question about that country | 0 failed, p50 188, p95 673 ms | 0 failed, p50 140, p95 679 ms |
| Grape, country and price | 0 failed, p50 93 ms | 0 failed, p50 96 ms |

**What this does and doesn't show**
- "Unrelated" is the hard case, such as a Spanish wine's vector with the filter set to Austria. Real questions probably sit between the two. **TODO:** check with real questions once OpenAI works.
- When the question was about the country or grape itself, the old search already found all 6 of the true best wines. The gain is for the other questions, where it found about 60 to 70% of them.
- 15 of the 17 remaining failures are France, Italy, Pinot Noir and Chardonnay. They have more than 7,000 wines each, so they still use the old method. The other two were the first search for Spain and for Portugal.
- Two more runs of 100 unrelated searches, during a slow spell, had 9 and 10 failures. Their files weren't kept, so they aren't in the table. Counting them, it is 36 of 500 failed, against 19 of 100 before.

**Tried and undone**
- A ceiling of 20,000 wines: France and Italy failed on their first searches, because that much data can't be read in 3 seconds.
- Checking the 600 nearest wines first, then comparing them all. It looked best in a [side-by-side test](benchmarks/fix2-side-by-side-vectors.json), but there each method warmed up data for the next. On its own it failed 36 of 300 unrelated searches, and grape, country and price searches went from about 95 to 480 ms.

## 3. Chat: waiting before the answer starts

Measured with the 30 baseline chat questions, without the AI writing step. 25 of the 30 look up wines.

**Changed**
- After OpenAI refuses for lack of credit or a bad key, chat skips it for 10 minutes. After any other failure, it skips it for 30 seconds.
- Lookups for several words, grapes or wines run at the same time.

| Step | Before | After |
|---|---|---|
| 3a. Skip the refused call (75 questions each) | p50 331, p95 1,369 ms | p50 222, p95 448 ms |
| 3b. Lookups at the same time (150 each, alternating runs) | p50 233, p95 488 ms | p50 148, p95 333 ms |

Both versions in 3b returned the same wines for every question. 120 searches with 5 running at once gave no errors. The load test later found that sharing one connection between threads does fail now and then; that is fixed.

**Limits**
- The 3a saving only exists while OpenAI refuses. After credits are added, smarter search can take up to 10 minutes to return, or comes back at once if the API is restarted.
- Full answers were not timed again, to avoid using more of the Groq allowance. Groq's own writing time, about 800 ms in the baseline, has not changed. **TODO:** repeat the full chat benchmark.

## Still slow

- **Wine pages that nobody opened recently**, when many people visit at once: about 8 s with 50 visitors. See [LOAD_TEST.md](LOAD_TEST.md).
- **A name searched for the first time** can be slow. Repeats come from memory. One took 3.0 s in the final run here.
- **Higher or Lower** and **Grape Match** are only slow for the first player each hour.
- **Groq's free limits** allow about 6 chat messages a minute for everyone together.
