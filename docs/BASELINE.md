# Baseline: speed, errors and cost

Measured on 13 December 2026, before any performance work. Raw timings are in [benchmarks/](benchmarks/), and the script is `API/scripts/benchmark.py`.

## How it was measured

- The real Flask app ran on a laptop and used the live Supabase database (`us-east-1`). The visitor limits were off.
- Requests went one at a time, so this says nothing about many visitors at once (Phase 5).
- 50 requests per database test and 30 chat messages (10 conversations of 3).
- p50 is the typical request. p95 is the slow end: with 50 requests it is the third slowest, so treat it as rough. Failed requests are counted under errors and left out of the times.
- Times include the laptop's distance to the database. The simplest request, reading one wine, takes 61 ms and is the practical floor. Numbers from a host near the database will differ.
- The app used the public read-only database key, which stops any query after 3 seconds.

## Chat

All 30 messages were answered, with no errors. The first two are left out of the timings because other tests were running on the database at that moment.

| | Messages | p50 | p95 | Slowest |
|---|---|---|---|---|
| **Whole answer, all messages** | 28 | 1,723 ms | 3,798 ms | 4,080 ms |
| Whole answer, questions that need wines | 23 | 1,950 ms | 3,798 ms | 4,080 ms |
| Whole answer, "what is…" questions | 5 | 803 ms | 864 ms | 864 ms |
| Stage: embedding, **refused every time** | 23 | 299 ms | 579 ms | 598 ms |
| Stage: finding wines (word search) | 23 | 611 ms | 2,717 ms | 2,728 ms |
| Stage: writing the answer (Groq) | 28 | 800 ms | 1,204 ms | 1,236 ms |

The OpenAI account has no credits. So the embedding time is only the wait for a refusal, and finding wines uses the fallback word search. **TODO:** repeat with working embeddings.

### Cost per message

| | Average | Highest |
|---|---|---|
| Tokens in | 1,091 | 1,439 |
| Tokens out | 209 | 352 |
| Cost at Groq's paid prices | $0.00051 | $0.00071 |

- That is about $0.51 per 1,000 messages, at [$0.33 per million tokens in and $0.71 out](https://console.groq.com/docs/model/openai/gpt-oss-120b) (checked 13 December 2026).
- The app's limit of 1,000 AI requests a day therefore caps Groq at roughly $0.51 a day for messages like these.
- The embedding cost is **TODO**: no call succeeded, so there is no real token count.

### Capacity: the Groq account is on free limits

Groq reported a limit of 8,000 tokens a minute. At about 1,300 tokens a message, that is **6 messages a minute for all visitors together**. Groq's [published free limit](https://console.groq.com/docs/rate-limits) of 200,000 tokens a day is about 150 messages. Beyond that, visitors get an error. The paid plan lists 250,000 tokens a minute.

## Explorer and other pages

| Request | p50 | p95 | Slowest | Errors |
|---|---|---|---|---|
| Read one wine (floor) | 61 ms | 87 ms | 162 ms | 0 of 50 |
| Explorer, no filter | 74 ms | 108 ms | 1,238 ms | 0 of 50 |
| Explorer, page 100 | 79 ms | 159 ms | 298 ms | 0 of 50 |
| Explorer, one grape | 65 ms | 353 ms | 768 ms | 0 of 50 |
| Explorer, one country | 69 ms | 632 ms | 1,258 ms | 0 of 50 |
| **Explorer, country and price** | 157 ms | 1,000 ms | 3,076 ms | **2 of 50** |
| Explorer, two grapes, country and price | 75 ms | 449 ms | 948 ms | 0 of 50 |
| Explorer, price range sorted by price | 111 ms | 740 ms | 1,064 ms | 0 of 50 |
| Explorer, search by name | 66 ms | 244 ms | 399 ms | 0 of 50 |
| Wine page | 314 ms | 454 ms | 559 ms | 0 of 50 |
| Wine of the day | 196 ms | 248 ms | 616 ms | 0 of 50 |
| Daily blind guess, first visitor of the day | 211 ms | 274 ms | 405 ms | 0 of 50 |
| Daily blind guess, everyone after | 1 ms | 1 ms | 2 ms | 0 of 50 |
| Tasting note practice | 193 ms | 260 ms | 317 ms | 0 of 50 |
| Higher or Lower, 12 random wines | 919 ms | 1,060 ms | 1,135 ms | 0 of 50 |
| Grape Match | 709 ms | 814 ms | 828 ms | 0 of 50 |

## Smarter search, database half only

This is what chat will use once embeddings work. Stored wine vectors stood in for questions.

| Search | p50 | p95 | Errors |
|---|---|---|---|
| No filter, 6 wines | 195 ms | 259 ms | 0 of 50 |
| No filter, 50 wines | 215 ms | 237 ms | 0 of 50 |
| **One country, 50 wines** | 718 ms | 2,968 ms | **11 of 50** |
| Grape, country and price, 50 wines | 90 ms | 329 ms | 0 of 50 |

The stand-in vectors are random wines, so they often come from a different country than the filter. That makes this test harder than real questions, which tend to be near the wines they ask about.

## Top 3 bottlenecks and proposed fixes

Nothing below has been changed yet. Each fix would be made alone, measured with the same script, and undone if it doesn't help.

### 1. Explorer fails when filtering by country and price

**Problem.** The first time a filter is used, it can hit the 3-second limit, and the visitor sees "The wine list didn't load". In a separate check before the 50-request run, 19 of 30 such requests failed, including both tries of "US, under $30". It gets fast once the data is in memory, so a quiet new site would see the slow case most.

**Cause.** To show "33,651 wines", the database opens 17,500 blocks of the wine table only to count rows.

**Fix.** Add an index holding country, score and price together, so counting and sorting need only the index. Replace the price index with one that also holds the wine id, which helps price sorting.

**Trade-off.** A few more MB on a 500 MB plan. No app code changes.

### 2. Smarter search fails for one country

**Problem.** 11 of 50 searches timed out, and others came back nearly empty: 1 wine for an Austrian search, though there are 2,535. Today this is hidden. It would appear in chat the day OpenAI credits are added.

**Cause.** The database finds the most similar wines from everywhere first, then throws away the wrong countries.

**Fix.** For every country except the US, compare all of that country's wines directly. In a quick test on five countries this always found 6 wines, while the current method found 0 to 2 in three of ten cases. It took 6 to 847 ms, against 82 to 1,171 ms now, though it was slower in four cases. Also fall back to word search if the smarter search fails.

**Trade-off.** Some searches that are fine now may get slightly slower.

### 3. Chat does avoidable waiting before it answers

**Problem.** A wine question takes about 2 seconds, and roughly 0.9 of that is spent before Groq starts writing.

**Cause.** Every message asks OpenAI again after being refused (299 ms), and the database lookups run one after another.

**Fix.** After a refusal, skip OpenAI for 10 minutes. Run the lookups at the same time.

**Trade-off.** After credits are added, the smarter search can take up to 10 minutes to return. The first saving disappears once credits are there.

### Also seen

- **Higher or Lower and Grape Match** take 0.7 to 0.9 s because they make many small database requests in a row. Easy to fix after the top three.
- **Groq's free limits** are an account decision, not a code change.
- **Showing the answer as it is written** would make chat feel faster, but not finish sooner. It is a larger change.
