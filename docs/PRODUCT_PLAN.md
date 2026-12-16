# Product plan

One loop holds the app together: **learn something, play with it, taste it, save it.**

## Who it's for

- **College students of legal drinking age** who are new to wine: a good bottle on a small budget, quick games, a night with friends.
- **Enthusiasts** who want to taste with more attention, keep notes and remember what they learn.

These are assumptions until real people are interviewed. TODO: interviews.

## The pages

| Page | Address | Its one job |
|---|---|---|
| Home | `/` | Show the next step |
| Learn | `/learn` | One path from "never bought wine" to "can describe a glass" |
| Play | `/play` | Daily challenge, games, review cards, points, levels and badges |
| Ask | `/chat` | Answer questions, with real wines you can save and the lesson behind the answer |
| Explore | `/explore` | Search every wine; the map, pairing, compare and taste quiz are tools inside it |
| My Cellar | `/cellar` | Wines to try, tasting journal, taste profile, progress and backup |
| Taste | `/taste` | A guide to use with a glass in hand |
| Tasting Night | `/night` | A blind tasting for friends on one shared phone |

The menu holds five: Learn, Play, Ask, Explore, My Cellar. Taste and Tasting Night open from Home, Play and My Cellar.

## Decisions

- **Drinking never earns points.** Points come from lessons, cards and games. Logging a wine or tasting one earns none, and doesn't count for the streak. A daily streak that rewards drinking would be harmful.
- **Points are worked out, not stored.** They are calculated from the progress already kept, so they can't drift, and old progress counted from day one.
- **No accounts.** (Changed on 15 December 2026: progress can now be saved with a nickname and a code, see the build log.) Everything stays in the browser. My Cellar offers a backup file and a transfer link, because clearing the browser erases it. Optional login is worth adding only if people ask for it.
- **Tasting Night uses one phone.** Passing a phone needs no server, no room codes and no guest data leaving the device. Joining from several phones would need all three. TODO: decide after watching real groups use it.
- **Near Me is hidden for launch.** It depends on outside map servers, and the communities list is empty. Set `NEXT_PUBLIC_NEAR_ME=1` to bring its links back.
- **The taste profile is arithmetic, not AI.** It averages what you wrote about the wines you rated 4 or 5, and it waits for three of them before saying anything.

## Not planned yet

Photos of labels, ratings shared between people, shopping links, and multi-phone tasting nights.
