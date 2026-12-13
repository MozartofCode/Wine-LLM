# How good are the recommended wines?

Phase 6, measured on 13 December 2026 against the live database. No AI service was called.

## Result

| | Before this project's filters | Start of this phase | Now |
|---|---|---|---|
| Wines that fit the question | 40% | 73% | **95%** |
| Questions where every wine fits | 6 of 40 | 24 of 40 | **38 of 40** |
| Questions with at least one right wine for each wine asked for | 23 of 40 | 34 of 40 | **38 of 40** |

"Before this project's filters" uses the old way of reading a question (commit `bdc8d88`) with today's word search. The old app as a whole can't be run, because it needs OpenAI.

**This is the word search**, which is what visitors get today. Meaning-based search is still unmeasured.

## How it was scored

- **40 questions** in five groups: region, budget, style, food, and follow-ups such as "Show me something cheaper". They are in [`questions.json`](../API/evaluation/questions.json).
- **Each wine is checked** against what the question asks for: country, place, grape, style and price. Every wine shown has to fit.
- **The right grapes for food** come from the app's own lessons. The lesson on Pinot Noir says salmon, for example.
- **Expected answers were written before the first run.** Half of the questions were used to find problems. For the other half, only totals were looked at while making changes.

| Half | Start | Before the last fix | Now |
|---|---|---|---|
| Used to find problems | 74% | 90% | 90% |
| Kept apart | 71% | **95%** | 100% |

**95% is the fairer number for the half kept apart.** The last fix, for salmon, came from looking at its one remaining miss, so the 100% is no longer an independent result.

To run it again:

```bash
cd API && venv/bin/python scripts/evaluate.py my-test --show tune
```

## What was tried

Each change was added on top of the one before.

| Change | Wines that fit | Every wine fits | Kept? |
|---|---|---|---|
| Start | 73% | 24 | |
| Understand "sub-$25", "20 dollars or less", "don't want to spend more than $50" | 80% | 26 | Yes |
| Understand "not Chardonnay" and "isn't Champagne" | 83% | 27 | Yes |
| Look only among red wines when someone asks for a red, and the same for other styles | 86% | 32 | Yes |
| Prefer grapes that reviewers connect with a word | 91% | 36 | Yes |
| Ignore everyday words such as "Sunday" | 93% | 37 | Yes, with a doubt |
| At most three wines of one grape | 88% | 33 | **No** |
| Ignore "salmon" when it means a color | 95% | 38 | Yes |

- **"More than $50" was a real mistake.** "I don't want to spend more than $50" was read as "at least $50".
- **Grapes reviewers connect with a word.** Zinfandel turns up in notes about ribs about five times as often as chance would give. So when someone asks about ribs, Zinfandel now goes first. It needs no AI, and it only uses this app's own reviews.
- **Salmon:** 383 notes say "salmon", and about half mean the color of a rosé. Asking for a wine with salmon returned six rosés. Now it returns Pinot Noir, as the lesson says.
- **The doubt about everyday words:** one more question became fully right, but the chicken question lost its only right wine. "Sunday" should not choose a wine, so the change stays.
- **Three of one grape** would give more choice. It cost 5 points, so it was dropped. The price is that most food answers now show a single grape.

**Number of wines per answer**, tested before the salmon fix: 3 gave 93%, 6 gave 93% and 10 gave 91%. It stays at 6, which leaves the sommelier some choice without lowering quality.

**Speed did not change noticeably**, measured before the salmon fix. In three rounds each, the typical search took 123 to 178 ms with the old code and 145 to 164 ms with the new.

## What still goes wrong

Two food questions have no wine that matches the lessons:

| Question | Lessons say | Search finds |
|---|---|---|
| Spicy Thai curry | Riesling, Chenin Blanc | Mostly Gewürztraminer |
| Roast chicken | Merlot, Chardonnay | Sangiovese, Sauvignon Blanc |

These are not clearly wrong. Reviewers do name those grapes with that food, and the lessons list only a few examples. A learner may still notice that the sommelier and the lesson disagree.

## Limits

- **It is small and made by hand.** One question is 2.5 points. A difference of one or two questions means little.
- **The questions and the fixes have the same author**, who knew all 40 questions while fixing. The half kept apart is a weaker test than questions from strangers.
- **Fitting is not the same as good.** A wine that has the right grape and price can still be a dull choice.
- **The style check uses the app's own list** of red and white grapes, so a mistake in that list would go unseen.
- **The written answers are not scored**, only the wines they are based on.

## TODO, once OpenAI has credits

- [ ] Score meaning-based search: `scripts/evaluate.py meaning --meaning`. It sends only short questions.
- [ ] Compare two ways of preparing the wine text: the tasting note alone, or the note with grape and place added. This means embedding a sample of wines again.
- [ ] Try both searches together.
- [ ] Add real questions from interviews and replace the weakest of these 40.
