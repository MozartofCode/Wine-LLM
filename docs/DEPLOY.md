# Putting Vine & Learn online

Nothing has been deployed yet. This is the plan, in order, with what only you can do. Prices were looked up on 13 December 2026. **Check each one before you pay.**

## The short version

| Part | Where | Monthly cost |
|---|---|---|
| Website | Vercel, Hobby plan | $0, for non-commercial use only |
| API | Render, Starter | about $7 |
| Database | Supabase, Pro | from $25 |
| Chat | Groq, paid plan | up to about $15 at 1,000 average messages a day |

That is about $32 a month plus chat. To try it with a few friends, the free plans work, with the two problems described under "Why not free".

## Before launch: only you can do these

**Must be done**

- [ ] **Decide about the wine data.** Copies of the dataset are listed as CC BY-NC-SA 4.0: non-commercial, with credit, and shared under the same terms. The reviews came from WineEnthusiast, which may have rights of its own. The site now shows one short line of each review, at most 110 characters and never more than half, and the file is out of the current repo. That lowers the risk but doesn't remove it: the full reviews are still in the database and some are sent to Groq with wine questions. The file was also removed from the repo's history on 14 December 2026, but GitHub still served it at old commit addresses that day, and one fork has its own copy. Ask GitHub Support to clear the old commits, and ask a lawyer about the rest.
- [ ] **Have a lawyer read the privacy, terms and credits pages.** They are written and linked from every page, but they are not legal advice. Ask about the law that should govern the terms, which they leave open, about running without an age check, and about the minimum age of 13 for saving a profile. The privacy page names Vercel, Render and Supabase, so change it if you host elsewhere.
- [ ] **Choose a contact email** that can be public. The website won't build without it.
- [ ] **Check the name.** A web search found no wine business called Vine & Learn, and vineandlearn.com showed no registration on 14 December 2026. Trademarks were not searched. Register the domain.
- [ ] **Copy the Supabase publishable key** for the API (Project Settings, API Keys). It can read the wines and open or save one profile at a time, which is all the live site needs. Keep the secret key, which can change everything, for importing wines on your own computer.
- [ ] **Set a monthly spending limit** at Groq, and at OpenAI if you add credits. This is the only hard stop on cost.

- [ ] **Keep this database to one app.** Another app shares the Supabase project. Anyone who finds the project's public key there could read the full wine reviews and create saved profiles without the API's limits. Move one of the two to its own project.

**Should be done**

- [ ] Have someone with a wine qualification read the lessons.
- [ ] Create a Plausible account, or leave its setting empty for no statistics.
- [ ] Check the packages for known security problems every month or so: `npm audit` in `frontend`, `pip-audit` for `API/requirements.txt`. There were none on 14 December 2026.
- [ ] Turn on Zero Data Retention in Groq's settings, so that it never keeps questions.

## Where to run the API

It needs to stay on all the time and keep one process running, because visitor limits, the daily AI budget and remembered answers live in its memory.

| Option | Good | Less good |
|---|---|---|
| **Render Starter, about $7 (recommended)** | Deploys from GitHub, nothing to install, always on | 512 MB of memory and half a processor |
| Fly.io, about $3 to $4 | Cheapest | Needs a container file and command-line tools |
| Railway, $5 with $5 of use included | Simple, similar to Render | The bill depends on use |
| Vercel Functions | One company for everything | Many short-lived copies, so limits and memory would need Redis first |

In a test on this laptop the API used about 142 MB, so 512 MB leaves room. Half a processor has not been tested: the load test ran on a laptop.

**Pick the region next to the database.** It is in `us-east-1` (Virginia), and every search makes at least one trip to it.

### Why not free

- **Render's free plan** sleeps after 15 minutes without visitors and takes about a minute to wake. The first visitor would wait or see errors.
- **Supabase's free plan** pauses the project after a quiet week, which has already happened once. It also has a 500 MB limit, and the database uses 353 MB.

## Steps

### 1. Database

1. Move the project to the Pro plan, if you decided to.
2. Nothing else: the live database is up to date. On 13 December 2026, Supabase's security check showed no errors, and visitors' email addresses can't be read publicly. Its three "search path" warnings are low risk here, because those functions run with the caller's own rights.

### 2. API on Render

Push the branch to GitHub and merge it. Then create a **Web Service** from the repo:

| Setting | Value |
|---|---|
| Root directory | `API` |
| Build command | `pip install -r requirements.txt` |
| Start command | `gunicorn app:app` |
| Health check path | `/api/health` |
| Region | Virginia |
| Instances | 1 |

Add these settings:

| Name | Value |
|---|---|
| `PYTHON_VERSION` | `3.12.14`, the version this was tested with |
| `GROQ_API_KEY` | from Groq |
| `OPENAI_API_KEY` | from OpenAI. The API won't start without some value here, even with no credits |
| `SUPABASE_URL` | from Supabase |
| `SUPABASE_KEY` | the publishable key |
| `CORS_ORIGINS` | the website's address, for example `https://example.com`, with no slash at the end. Add the `www` address after a comma if you use it |
| `SITE_KEY` | a long random secret (below) |
| `TRUST_PROXY` | start with `1`, then check it in step 4 |
| `AI_DAILY_LIMIT` | `1000 per day`, or less to begin with |

To make the secret:

```bash
openssl rand -hex 32
```

Leave `FLASK_DEBUG` out. It would let strangers run code on the server. Leave `NEAR_ME` out too (see "Switching on Near me").

### 3. Website on Vercel

Import the same repo with **root directory** `frontend`. Add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | the public https address. The build stops without it |
| `NEXT_PUBLIC_API_URL` | the Render address |
| `SITE_KEY` | the same secret as in the API. **Never call it `NEXT_PUBLIC_…`**, which would show it to everyone |
| `NEXT_PUBLIC_CONTACT_EMAIL` | the public contact address. The build stops without it |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | your domain, if you use Plausible |

These are read while the site is built, so build again after changing one. The API has to be running during the build, or pages that show wines start out empty.

Preview versions of the site have other addresses, so the API refuses their browser requests. That is intended.

### 4. Check the visitor address

Every limit counts by visitor address, so this matters most. Open `https://YOUR-API/api/health` in a browser and compare `your_address` with the address a site such as `https://icanhazip.com` shows you.

- **They match:** good.
- **They don't:** raise `TRUST_PROXY` by one and check again. While it is too low, many visitors share one limit.

Then check that nobody can fake an address. This must still show your own address, not `1.2.3.4`:

```bash
curl -H "X-Forwarded-For: 1.2.3.4" https://YOUR-API/api/health
```

If it shows `1.2.3.4`, `TRUST_PROXY` is too high and anyone could avoid the limits.

### 5. Check the site

- [ ] Home, a lesson, a place page and a wine page open.
- [ ] Explorer shows wines. If not, look at `CORS_ORIGINS` first.
- [ ] One chat question gets an answer with wine cards.
- [ ] Eleven quick chat questions: the last one is politely refused.
- [ ] `/sitemap.xml` shows your address, not `localhost`.
- [ ] Sharing a wine link shows its picture.
- [ ] The four pages at the bottom (About, Terms, Privacy, Sources) open, and the contact link works.
- [ ] Save a profile after a lesson, open it with the code in another browser, then delete it.
- [ ] The browser's console shows no "Content Security Policy" errors.

Set up a free uptime monitor on `/api/health`. It only shows that the API is running, so add a second one on `/api/wines/of-the-day`, which also needs the database at least once a day.

### If something goes wrong

Render and Vercel can both go back to an earlier version from their dashboards. Database changes are not undone that way.

## Limits and cost

| What | Limit |
|---|---|
| Chat | 10 a minute and 100 a day per visitor |
| Winemaking simulator | 20 a minute and 100 a day per visitor |
| Chat and simulator for everyone together | 1,000 a day |
| Community form | 5 an hour per visitor |
| New saved profiles | 10 an hour per visitor, and none once the table reaches 60 MB |
| Saving and opening a profile | 60 a minute per visitor |
| Any other page of the API | between 20 and 120 a minute per visitor |
| Pages loaded by the website's server | 1,200 a minute |

**Chat cost.** A message cost $0.00051 on average in the [baseline](BASELINE.md), so 1,000 a day is about $0.51 a day. Longer conversations cost more.

**What the daily limit does not do.**

- It starts again from zero whenever the API restarts, including after each deploy. The spending limit at Groq is the real stop.
- Ten addresses sending 100 messages each can use it up, and chat then stops for everyone until the next day. That protects your money, not the chat.
- It counts requests, not cost.

**Groq's free plan** manages about 6 messages a minute for everyone together, which is enough to test and too little to launch.

**Database connections.** The API opens at most 50 web connections to Supabase, which shares them over its own pool. Postgres allows 60 connections and 24 were in use when checked. More copies of the API are fine for this, but they need `RATELIMIT_STORAGE_URI` set to a shared Redis first, or every limit doubles.

## Switching on Near me

The map of nearby places and the community form are off, so the site collects no locations or email addresses. To switch them on:

| Where | Name | Value |
|---|---|---|
| API | `NEAR_ME` | `1` |
| API | `TURNSTILE_SECRET` | from Cloudflare. Without it the form stays closed |
| API | `OSM_USER_AGENT` | `VineAndLearn/1.0 (+https://your-site)`, so the map services can reach you |
| API | `SUPABASE_KEY` | a secret key, because the form writes to the database |
| Website | `NEXT_PUBLIC_NEAR_ME` | `1` |
| Website | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | from Cloudflare |
| Website | `NEXT_PUBLIC_MAP_TILE_URL`, `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION` | from a map provider. OpenStreetMap's own tiles are for light use |

The privacy page then adds its own section about this. Read it again first.

### Community submissions

New entries wait until you approve them in Supabase. There were none on 13 December 2026. Open each link yourself before you approve it.

Approve one and delete its email address in the same step:

```sql
update communities set status = 'approved', submitter_email = null where id = 123;
```

Delete addresses you no longer need, for example after 30 days:

```sql
update communities set submitter_email = null where created_at < now() - interval '30 days';
```

## What was tested, and what wasn't

**Tested on a laptop, 13 December 2026:** a clean install with Python 3.12, all API tests, the production server and the production website together. 140 wine pages loaded in under a minute through the website with none refused. Before this phase the limit would have been 120. A faked address was ignored with two simulated proxies, and the secret was in none of the files sent to browsers.

**Not tested:** Render and Vercel themselves, how many proxies Render uses, speed on half a processor, Turnstile with real keys, and meaning-based search.

## Sources

[Render free plan](https://render.com/docs/free), [Render prices](https://render.com/pricing), [Fly.io prices](https://fly.io/docs/about/pricing/), [Railway plans](https://docs.railway.com/reference/pricing/plans), [Supabase prices](https://supabase.com/pricing), [Supabase pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines), [Groq spending limits](https://console.groq.com/docs/spend-limits). The $7 for Render comes from other sites that quote it, so look at Render's own page.
