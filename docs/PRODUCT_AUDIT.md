# Product audit (Phase 1)

Audited at commit `bdc8d88`, 13 December 2026. No application code was changed.

**Target user:** someone learning wine seriously, for example for a sommelier-style course.

**What was and wasn't tested.** All app code and content was read. Pages were opened in a browser, on desktop and phone sizes. Filter extraction and the Blind Guess word-hiding were run offline over real inputs. The Supabase project (`wine-llm-v2`) was **paused**, so nothing that reads the database could be tested live: chat answers, search results, wine pages with data, Blind Guess, Grape Match and Higher or Lower. Those ratings come from the code. Near Me was also only read, not run.

## Summary

The base is good: clear short lessons, real tasting notes, no accounts, clean lint and types. Two things hold it back for a serious learner:

1. **Nothing helps them remember.** A lesson ends with 3 questions and is never reviewed. Wrong answers are not saved.
2. **The sommelier often searches for the wrong thing.** This is fixable, and it affects chat, pairing, the taste quiz and lesson links.

## Features, rated for a serious learner

| Feature | Rating | Why |
|---|---|---|
| Lessons: tasting (8), grapes (15), regions (8) | 4/5 | Clear and accurate overall. Beginner depth. No review afterwards. |
| Lesson quizzes | 2/5 | Too easy to guess (see below). Mistakes are not saved. |
| Glossary (40 terms) | 3/5 | Good definitions and pronunciation. No practice mode. Too short for "every wine word you'll run into". |
| Winemaking story and simulator | 4/5 | Shows cause and effect well. Pressing the button earns the stamp, with no check of understanding. |
| History timeline | 3/5 | Pleasant. Lower priority for exams. |
| Blind Guess (daily) | 4/5 | Real notes, a good habit. One a day, and no explanation of why the note points to that grape. |
| Grape Match | 4/5 | Closest thing to real practice. Results are not used for learning. |
| Map Drop | 3/5 | Good region recall. European countries are tiny tap targets on a phone. |
| Higher or Lower | 1/5 | Fun, but guessing prices teaches little. |
| Today page | 3/5 | Good habit loop. The lesson card does not follow the learner's progress. |
| Passport and certificates | 3/5 | Good motivation. Shows what is finished, not what is known. |
| Sommelier chat | 2/5 | Good idea, wrong search results too often. |
| Pairing | 2/5 | Same search problem as chat. |
| Taste Quiz | 2/5 | A shopping helper. Easily confused with the lesson quizzes. |
| Explorer | 3/5 | Useful filters. No search by name. |
| Compare | 2/5 | Side-by-side study is valuable, but only 100 wines can be found. |
| Wine pages | 3/5 | Good links to lessons. |
| Map by country | 2/5 | A shortcut to the Explorer. |
| Near Me and communities | 2/5 | Off the learning path. Adds most of the moderation and personal-data work. |

## Problems found

### Sommelier search (highest impact)

- **"US" is matched inside other words** (`API/rag/retriever.py`, `extract_filters`). "s**us**hi", "m**us**hroom", "asparag**us**", "j**us**t" and "delicio**us**" all limit results to American wine. "Fresh sushi" is one of the app's own pairing suggestions. "Im**port**ant" limits results to Port.
- **5 of the 8 region lessons send a prompt that is searched wrongly**, because only one grape and one country are kept:

  | Lesson | Prompt asks for | Search is limited to |
  |---|---|---|
  | USA | Oregon Pinot Noir and a Washington red | Pinot Noir |
  | Australia and NZ | Barossa Shiraz and Marlborough Sauvignon Blanc | Sauvignon Blanc |
  | Argentina and Chile | Argentine Malbec and a Chilean red | Malbec from Chile |
  | Germany and Austria | German Riesling and Austrian Grüner Veltliner | Grüner Veltliner from Austria |
  | Portugal | Dry Douro red, compared with Port | Port |

- **Follow-ups lose the conversation.** Only the latest message is searched, so the "Cheaper" button searches for the words "Show me something cheaper than these."
- **Common wording is missed:** "Italian", "French", "Spanish", "up to $30", "between $20 and $40", and the taste quiz's own "around $20-50".
- **Factual questions also trigger a wine search** and an instruction to recommend 2 to 4 wines.

### Learning

- In the 54 hand-written questions, the second option is correct 33 times (61%).
- In grape quizzes, wrong descriptions always come from the other color of grape. Knowing only "Nebbiolo is red" is enough.
- Two of three correct earns a stamp, so a certificate does not show mastery.
- Blind Guess includes 5 grapes with no lesson: Cabernet Franc, Grüner Veltliner, Viognier, Gewürztraminer and Gamay.
- Missing topics: sparkling, sweet and fortified wine lessons, a structured tasting grid, and wine faults beyond cork taint.
- The daily "60-second sip" button stays disabled when a sip repeats, so a returning learner cannot use it to keep a streak.

### Explorer, Compare and errors

- Compare only searches the 100 top-scored wines of 111,567.
- Explorer filters, sort and page are not saved in the URL, so a filtered view cannot be shared and Back loses it. The README says otherwise only for links that are typed or generated.
- Sorting has no tie-breaker, so many wines with equal scores can repeat or be skipped between pages. From the code; to be confirmed against the live database.
- Each keystroke in the price box sends a request, and slow replies can overwrite newer ones.
- When the database is down, Explorer says "No wines match those filters" and a wine page returns 404. Search engines could drop those pages. Confirmed in the browser.

### Focus and design

- The home page leads with "Find your next favorite bottle", which speaks to shoppers. Learning is the second of three cards.
- The menu has 18 links in 5 groups plus Passport. A new learner is not told where to start, and a returning one is not told what is next.
- The look is generic: Arial, pastel gradients, emoji icons and near-identical cards.
- Most pages built as client pages (chat, explore, quiz, pair, compare) share the title "Pour Decisions".

## Facts to correct in lessons

| Where | Issue | Confidence |
|---|---|---|
| How to taste, step 4 | "Sweetness on the tip of your tongue" repeats the tongue-map myth | High |
| Pairing lesson and daily sip | "What grows together goes together... paella and Rioja". Paella is from Valencia, not Rioja | High |
| History, "c. 3000 BC" | The labelled jars and Tutankhamun belong to the New Kingdom, over 1,500 years later | High |
| Daily history, "1600" | The text describes England ruling Bordeaux in the Middle Ages (1152 to 1453) | High |
| Reading labels | Says every label shows a vintage. Non-vintage wines do not, as another card in the app notes | High |
| Glossary, Grand Cru | In Champagne the term ranks villages, not vineyard sites | Medium |
| Glossary, Crianza | "At least two years" fits reds. Whites and rosés have a shorter rule | Medium |

This was a read-through, not expert review. Have someone with a wine qualification check the lessons before launch.

## Risks

**Decide before launch**

- **Dataset license.** Mirrors of the Kaggle wine-reviews dataset list it as CC BY-NC-SA 4.0: non-commercial, with credit, share-alike. The notes were scraped from Wine Enthusiast, whose own rights may also apply. The site shows full notes with no credit to the source, and the repo contains the full CSV. Ads, affiliate links or paid features would conflict with "non-commercial". This needs a decision and possibly legal advice.
- **Old data.** The dataset was collected in 2017, so prices and vintages are out of date. The site does not say so.

**Fix before launch**

- **Open-ended chat cost** (`API/app.py`). No limit on message length or history, and no overall daily cap, only per-visitor limits. `/api/simulate` also calls the paid embeddings API. A link to `/chat?prompt=...` sends a message as soon as it opens, and again on every refresh.
- **Chat accepts any message role** from the browser, including "system", so a caller can override the sommelier's instructions.
- **Outdated packages.** `npm audit` reports 1 critical and 7 high issues, with the critical one in Next.js 15.2.4. It suggests 15.5.29, which is not a major version change.
- **Debug mode.** `python app.py` runs Flask with its debugger on. Fine locally, unsafe in public.
- **Personal data.** Community submissions store an optional email with no deletion rule. There is no privacy page, and visitors are not told that chat text goes to Groq and OpenAI.
- **Free database pausing.** Already happened once. A paused project takes most of the site down.

**Housekeeping**

- No automated tests. About 35 of 50 UI component files are unused. `package.json` is still named `my-v0-project`.

## Top 5 improvements, ranked

### 1. Make the sommelier search correctly (effort: M)

Match whole words only, understand "Italian" and price ranges, handle two-wine requests, keep context in follow-ups, answer factual questions without forcing wine picks, and cap message size. Four features depend on it, and a learner who gets American wine for a Barossa question will stop trusting the app. The old version stays in git so Phase 6 can report a true before and after.

### 2. Study mode: flashcards and weak areas (effort: M). Worth building: yes

The strongest reason for a serious learner to return, and it needs no new facts, accounts or paid calls. Existing content gives 40 glossary terms, 15 grape profiles, 30 regions and 99 lesson questions.

- Flashcards spaced out over days, so hard cards return sooner.
- A weak-areas view by topic, fed by flashcards and lesson quizzes, saved in the browser.
- Harder quiz options, shuffled answers, and missed questions added to review.

**Blind-tasting practice: yes, but second (effort: M).** Unlimited real notes, step by step: structure, likely climate, then grape, against similar grapes, with the profile shown afterwards. It should be called "tasting-note practice", because reading a note is not the same as tasting a wine.

### 3. Learning-first home page and a new look (effort: M)

A clear promise to learners, "continue where you left off", a simpler menu (Learn, Practice, Explore, Ask) with Near Me and price games moved down, and a distinctive visual style. First impressions decide whether visitors stay, and Study mode needs an obvious home.

### 4. Repair Explorer and Compare (effort: M)

Search all wines by name, put filters in the URL, stable page order, honest error messages. Compare becomes a real study tool, such as Barolo beside Brunello.

### 5. Fill the course gaps (effort: L)

Sparkling, sweet and fortified lessons, the 5 missing grapes, and a tasting grid. High value, but it needs wine facts that are not in the repo, so it needs sources you approve first.

### Not recommended now

More games, a bigger Near Me, or more certificates. They add breadth where the product needs depth.
