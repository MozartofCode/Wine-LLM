# Load test: many visitors at once

Measured on 13 December 2026 with `API/loadtest/`. Raw results: [first run](benchmarks/first-load.json), [second run](benchmarks/second-load.json).

**Result:** 10 visitors at once work well. At 25, about 4% of requests fail. At 50 the app is too slow to use and 9% fail. The database is what gives way.

## How it was tested

- Simulated visitors browse the Explorer, open wine pages, search by name, practise tasting notes and play the games. They pause 2 to 10 seconds between requests.
- Each step lasts 90 seconds, including a few seconds while visitors arrive. The test stops when over 5% of requests fail or the slow end (p95) passes 10 seconds. It was meant to go up to 200 visitors and stopped at 50 both times.
- The API ran on a laptop under gunicorn with 2 processes of 8 threads, so it handles 16 requests at a time. It used the live Supabase database with the public read-only key.
- The per-visitor limits stayed on, with a separate address for each visitor.
- No chat messages were sent. The test server had fake AI keys.

## Results

After fixing the bug described below:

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

### 2. The database picks a bad plan for country and price (not fixed)

48 of the 71 failures in the second run were Explorer requests with a country and a price. This is the problem [fix 1](PERFORMANCE.md) was meant to solve, and it only partly did.

The database's web layer keeps query plans to reuse. After a few uses it can switch to one general plan for every country. That plan expects a handful of wines and opens the table for each one. For the US it took **14.7 s**. The same count planned for the US took **0.4 s**. The public key's limit is 3 s, so visitors see an error.

**Proposed fix:** one database setting (`plan_cache_mode = force_custom_plan`) for the roles the API uses, so each query is planned for its own country. It changes no data and is easy to undo. The cost is planning each query again, which took 2 to 117 ms in the plans looked at here.

### 3. Slow queries hold up everything else (not fixed)

With 50 visitors, even the list of filter options, which never touches the database, took 290 ms at p50 and 7.2 s at p95. Normally it takes 3 ms. All 16 slots were waiting for the database. Wine pages suffered most, at 8.6 s, because each makes three database requests in a row.

**Proposed fix:** remember answers in the API. The catalogue only changes when it is re-imported, yet the same counts, similar wines and first pages are worked out again for every visitor.

## What this does not show

- **Real visitors.** The mix of pages and the pauses are guesses. Real people may click less often, so "25 visitors" here may be more than 25 real ones. **TODO:** replace with the real mix from analytics.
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
