# Metrics

How we tell whether Vine & Learn helps people learn wine. There are no results yet: the app is not live. Every target is **TODO** until there are a few weeks of real use.

## The four numbers to watch

All four come from plain events, so they need no paid Plausible features. Use **total events**, not unique visitors, for every one of them (see "Limits").

| Metric | Question it answers | How to calculate it | Target |
|---|---|---|---|
| **Activation rate** | Do new people get to the point of the app? | `activated` ÷ unique visitors in Plausible, same period | TODO |
| **Weekly returning users** | Do people come back in a later week? | `weekly_returning`, per Monday-to-Sunday week | TODO |
| **Returning share** | Is the weekly audience loyal or all new? | `weekly_returning` ÷ `weekly_active` | TODO |
| **Lessons per active user** | How much do people learn in a week? | `lesson_completed` ÷ `weekly_active`, per week | TODO |

- **New user:** a browser that confirms its age for the first time. The age question is already remembered, so this happens once per browser.
- **Activated:** completes a first lesson, meaning at least 2 of 3 questions right. A finished lesson is the smallest real sign of learning. This is a starting guess: check later whether activated people do come back more.
- **Active:** finishes at least one learning activity: a lesson, a review round, a tasting note, the daily Guess the Grape, a game, the wine simulator or the daily 60-second lesson. Browsing wines, asking the sommelier, saving a wine or logging a tasting does not count.
- **Returning:** active this week, and also active in any earlier week.

## Events

Names are sent exactly as written. "Detail" is the extra information sent with the event.

| Event | Sent when | Not counted | Detail |
|---|---|---|---|
| `profile_created` | Someone saves their progress under a nickname | Later saves | none |
| `profile_opened` | Someone opens saved progress with a code | Automatic updates | none |
| `activated` | The first lesson ever is completed | Later lessons | none |
| `weekly_active` | First learning activity of the week | Anything else that week | none |
| `weekly_returning` | Same moment, if active in an earlier week | First-ever week | none |
| `lesson_completed` | A lesson is passed, or the wine simulator is finished, for the first time | Repeats and failed tries | `lesson`: which one |
| `review_completed` | A round of review cards is finished | Rounds left halfway | `cards`, `missed` |
| `note_practice_answered` | A grape is picked for a tasting note | Skipped notes | `correct` |
| `blind_guess_played` | The daily Guess the Grape ends, solved or not | Unfinished games | `solved`, `guesses` |
| `blind_guess_shared` | The result is copied or shared | Cancelled shares | none |
| `chat_message_sent` | A question goes to the wine guide | Nothing: failed answers count too | `from`: `typed`, `suggestion`, `refine` or `link` |
| `quiz_completed` | All four steps of the taste quiz are answered | Lesson questions, which are `lesson_completed` | none |
| `compare_used` | Two or more wines are side by side, once per page visit | Later changes on the same visit | none |
| `explore_filter_used` | A search, grape, country, price or sort is set | Removing a filter, paging, arriving with filters in a link | `filter`: which kind, never its value |
| `wine_saved` | A wine is added to the list to try | Removing one | none |
| `tasting_saved` | A new journal entry is saved | Edits | `described`: whether any smells were picked |
| `night_finished` | A Tasting Night reaches its results | Nights ended early | `theme`, `guests`: how many, never their names |

Plausible also records page views, time on page, country, device type and where visitors came from.

## Privacy

- No cookies and no visitor ID of our own. Saved profiles are never connected to statistics.
- Plausible's normal script sends the full page address. Ours can contain a chat question, a wine search, a location, or someone's whole progress (the My Cellar transfer link). So the app removes everything after `?` and `#`, except campaign tags such as `utm_source`, before anything is sent. Tests cover this.
- The code allows only the events and details listed above. Typed text is never sent.
- Returning weeks are worked out in the browser, from the active days already kept for the streak. Only "came back" is sent, never the days.
- When analytics is on, the footer says so in one sentence.

**To check before launch:** using information stored in someone's browser for statistics may need consent in some countries, even without cookies. `weekly_active`, `weekly_returning`, and `activated` depend on it. Ask someone qualified about your main countries.

## Limits

- **Unique visitors are per day.** Plausible counts one person on two days as two visitors. Don't use weekly "unique visitors" as a number of people.
- **A browser is not a person.** A second device, a private window or cleared data looks like someone new. Moving progress with the transfer link keeps the history, but the new device still counts as a new visitor. The same is true for a save code.
- **Some visitors are missing.** Ad blockers can block Plausible.
- **Activation lags.** Someone may confirm their age one week and finish a lesson the next. Compare whole months once there is enough data.
- **Small numbers mislead.** With a few dozen users, one person moves every rate.

## Turning it on

1. Create a site in Plausible. It has a 30-day trial and no free plan; check current prices.
2. Set `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` to that site's domain, then rebuild the frontend.
3. In Plausible, add each event above as a custom event goal, spelled exactly the same.
4. The details (`lesson`, `from` and so on) show up only on Plausible's Business plan. The four main numbers work without them.

Plausible bills page views and custom events together, so each event counts towards the plan's limit.

Nothing is sent from localhost by default. To see events while developing, set `NEXT_PUBLIC_PLAUSIBLE_ENDPOINT` to a local address that prints what it receives.
