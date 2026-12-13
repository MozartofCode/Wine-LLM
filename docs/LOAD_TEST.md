# Load test: many visitors at once

Measured on 13 December 2026 with `API/loadtest/`. Raw results: [first](benchmarks/first-load.json), [second](benchmarks/second-load.json), [third](benchmarks/third-planned-load.json) and [fourth run](benchmarks/fourth-remembered-load.json).

**Result:** 25 visitors at once work well: no request failed and the slowest took 1.2 s. At 50, almost nothing fails (2 of 806) and most pages are instant, but wine pages take about 8 s. Before the fixes, 4% failed at 25 visitors and 9% at 50. The database is still what gives way first.

## How it was tested

- Simulated visitors browse the Explorer, open wine pages, search by name, practise tasting notes and play the games. They pause 2 to 10 seconds between requests.
- Each step lasts 90 seconds, including a few seconds while visitors arrive. The test stops when over 5% of requests fail or the slow end (p95) passes 10 seconds. It was meant to go up to 200 visitors. The first two runs stopped at 50, the last two at 100.
- The API ran on a laptop under gunicorn with 2 processes of 8 threads, so it handles 16 requests at a time. It used the live Supabase database with the public read-only key.
- The per-visitor limits stayed on, with a separate address for each visitor.
- No chat messages were sent. The test server had fake AI keys.

## Results

Four runs, each with one more fix than the one before. Failed requests:

| Visitors | 1. Before | 2. Own connections | 3. Better plans | 4. Remembered answers |
|---|---|---|---|---|
| 5 | 2 of 87 | 0 of 99 | 0 of 90 | 0 of 98 |
| 10 | 3 of 179 | 1 of 195 | 0 of 190 | 0 of 188 |
| 25 | 12 of 427 | 16 of 388 | 3 of 415 | 0 of 487 |
| 50 | 41 of 740 | 54 of 611 | 12 of 750 | 2 of 806 |
| 100 | not reached | not reached | 12 of 713 | 5 of 1,135 |

The last run, with all fixes:

| Visitors | Requests per second | Failed | p50 | p95 | Slowest |
|---|---|---|---|---|---|
| 5 | 1.1 | 0 of 98 | 82 ms | 1.2 s | 2.5 s |
| 10 | 2.2 | 0 of 188 | 75 ms | 990 ms | 2.3 s |
| 25 | 6.0 | 0 of 487 | 4 ms | 360 ms | 1.2 s |
| 50 | 9.9 | 2 of 806 | 4 ms | 7.8 s | 17.5 s |
| 100 | 13.9 | 5 of 1,135 | 230 ms | 12 s | 27.5 s |

The third run, with the database setting but no remembered answers:

| Visitors | Requests per second | Failed | p50 | p95 | Slowest |
|---|---|---|---|---|---|
| 5 | 1.0 | 0 of 90 | 110 ms | 1.3 s | 2.1 s |
| 10 | 2.2 | 0 of 190 | 110 ms | 1.0 s | 2.8 s |
| 25 | 5.1 | 3 of 415 | 180 ms | 3.1 s | 8.7 s |
| 50 | 9.2 | 12 of 750 | 230 ms | 4.8 s | 14.1 s |
| 100 | 8.7 | 12 of 713 | 6.1 s | 19 s | 30.0 s |

The second run, with only the bug fix (part 1 below):

| Visitors | Requests per second | Failed | p50 | p95 | Slowest |
|---|---|---|---|---|---|
| 5 | 1.1 | 0 of 99 | 100 ms | 1.3 s | 2.4 s |
| 10 | 2.3 | 1 of 195 | 93 ms | 1.0 s | 3.2 s |
| 25 | 4.8 | 16 of 388 (4%) | 180 ms | 3.3 s | 10.1 s |
| 50 | 7.5 | 54 of 611 (9%) | 1.3 s | 10 s | 20.3 s |

The first run, before the fix:

| Visitors | Requests per second | Failed | p50 | p95 | Slowest |
|---|---|---|---|---|---|
| 5 | 1.0 | 2 of 87 | 120 ms | 2.1 s | 4.0 s |
| 10 | 2.1 | 3 of 179 | 110 ms | 1.3 s | 3.9 s |
| 25 | 5.2 | 12 of 427 (3%) | 120 ms | 1.1 s | 3.1 s |
| 50 | 9.1 | 41 of 740 (6%) | 350 ms | 4.6 s | 9.8 s |

The second run was not faster overall, and at 50 visitors it was slower. The bug fix removed one kind of failure, not the main limit. With one run each on a database whose speed varies, the gap between the two runs can't be explained from this data.

Two more runs were thrown away because the laptop went to sleep. The script now checks for that.

## What broke

### 1. Visitors shared one database connection (fixed)

The Supabase library sent every request over a single HTTP/2 connection, which is not safe when several threads use it. Requests failed with "Resource temporarily unavailable": 42 times in the first run, at 25 and 50 visitors, and never in the second.

Each request in progress now gets its own connection (`API/db/supabase_client.py`). In a separate check of 800 single-wine lookups, 8 and 16 at a time, 37 failed before and none after.

### 2. The database picked a bad plan for country and price (fixed)

48 of the 71 failures in the second run were Explorer requests with a country and a price. This is the problem [fix 1](PERFORMANCE.md) was meant to solve, and it only partly did.

The database's web layer keeps query plans to reuse. After a few uses it can switch to one general plan for every country. That plan expects a handful of wines and opens the table for each one. For the US it took **14.7 s**. The same count planned for the US took **0.4 s**. The public key's limit is 3 s, so visitors see an error.

One database setting (`plan_cache_mode = force_custom_plan`) now makes the database plan each query for its own country. It changes no data and is easy to undo: see `API/db/migrations/004_plan_each_api_query.sql`. The cost is planning each query again, which took 2 to 117 ms in the plans looked at here.

- Country and price failures at 50 visitors: 38 before, 1 after.
- 160 filter combinations, three times each: none failed and the slowest took 1.1 s. Before, 5 of the 160 failed.

### 3. Slow queries hold up everything else (better, not solved)

In the second run, with 50 visitors, even the list of filter options, which never touches the database, took 290 ms at p50 and 7.2 s at p95. Normally it takes 3 ms. All 16 slots were waiting for the database. Wine pages suffered most, at 8.6 s, because each makes three database requests in a row.

The API now remembers answers for up to a day (`API/db/remember.py`), because the catalogue only changes when it is re-imported. The games and tasting notes deal from a set of wines drawn once an hour.

| p50 at 50 visitors | Third run | Fourth run |
|---|---|---|
| Explorer, country and price | 200 ms | 4 ms |
| Search by name | 670 ms, 10 of 28 failed | 4 ms, 0 of 30 failed |
| Higher or Lower | 1.6 s | 4 ms |
| Grape Match | 1.5 s | 7 ms |
| **Wine pages** | **3.1 s** | **7.9 s** |

**Wine pages are now the limit.** The test opens a random one of 111,567 wines, so the memory almost never has it. Finding similar wines is the slow part. When that times out, the page opens without them, so it isn't counted as a failure above; the server logged 65 timeouts at 50 visitors and 80 at 100, nearly all hidden this way. Why they were slower than in the third run isn't known. At 25 visitors they were faster (2.2 s before, 440 ms after).

**A possible next step:** work out similar wines for the whole catalogue once and store them. It needs space in a database that is at 352 of 500 MB, so it hasn't been started.

**Good to know**
- After an import, restart the API, or old answers can stay for a day.
- Each server process has its own memory, about 20 MB more when full (an estimate), and starts empty.

## What this does not show

- **Real visitors.** The mix of pages and the pauses are guesses. Real people may click less often, so "25 visitors" here may be more than 25 real ones. **TODO:** replace with the real mix from analytics.
- **How often memory helps.** The test picks countries, grapes, prices and names from short lists, so answers repeat more than they might with real people. It also picks wine pages at random, when real visitors would open popular ones more often. The first makes the fourth run look better than real life, the second worse.
- **A fully quiet laptop.** Light work, such as running the website's tests, went on during the fourth run.
- **Chat.** It has its own, lower ceiling: Groq's free limits allow about 6 messages a minute for everyone together ([baseline](BASELINE.md)).
- **The website itself.** Only the API was tested, not the Next.js pages, images or a browser.
- **A hosted setup.** A laptop has far more processing power than a small server, but is further from the database.
- **The map and location search.** They rely on free services run by others, so they were left out on purpose.
- **Long or sudden traffic.** Steps were 90 seconds. Running for hours, or a spike from a popular post, was not tested.

## Run it again

It puts real load on the database in `API/.env`, so don't run it while people are using the site.

```bash
cd API && venv/bin/pip install -r requirements-dev.txt
```

```bash
python3 -m venv /tmp/locust && /tmp/locust/bin/pip install locust==2.34.0
```

```bash
venv/bin/python loadtest/run.py --locust /tmp/locust/bin/locust --label my-run
```
