# Status

The MVP is built: all nine phases of `docs/changes/mvp/plan.md` are done.

## Starting it for the first time

1. Install [Node.js](https://nodejs.org) 24 or later, and [uv](https://docs.astral.sh/uv/getting-started/installation/).
2. In this folder, run `npm run dev`. The first time, it downloads the packages, which needs the internet, and loads the sample data.
3. Open the address it prints, http://localhost:5173. Press Ctrl+C to stop it.

After the first start, Accountable works offline.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts Accountable and prints the address to open |
| `npm run seed` | Deletes everything and loads fresh sample data |
| `npm run clear` | Deletes everything and leaves Accountable empty |
| `npm test` | Runs all the tests, on a database of their own, and fails if any fails or a `test.only` was left in. Needs Google Chrome |

`seed` and `clear` don't ask first, and what they delete can't be recovered.

**Before a demo, run `npm run seed` on the day.** The sample data's dates are set around the day it's loaded, so a month later most of its deals are late.

## Done

- Phases 1 and 2: the app starts with one command, and the drag-and-drop trial.
- Phases 3 and 4: the database, the business rules, the sample data and the API.
- Phases 5 and 6: the tables, the forms, the record pages, activities and timelines.
- Phases 7 and 8: the pipeline and the dashboard.
- Phase 9: empty screens, keyboard only, 1,000 contacts, offline, and a walk-through of a salesperson's day in Chrome.
- The dashboard and the pipeline compared with the chosen mockup in Chrome, at 1440 by 900 and 1280 by 720, and what differed fixed.
- After the MVP: the docs reorganized. `docs/spec.md` describes the whole product as it stands, and each change has its own folder in `docs/changes/`.
- Coding standards: `AGENTS.md` points to `docs/STANDARDS.md`, and every review checks changes against it.

## Found in review

The `mvp` branch was reviewed against `docs/REVIEW.md` on December 29, 2026. Each fix has a test.

| No. | Severity | Issue | Status |
|---|---|---|---|
| 1 | Important | On the pipeline, "Try again" loads only the deals. If the stages failed to load too, the page goes blank, with no message (A5) | Fixed: it loads both, and says so when either fails |
| 2 | Important | "Add deal" and "Edit" on a deal do nothing, with no message, when the stages can't be loaded (A5) | Fixed: a dialog says so and offers "Try again" |
| 3 | Nit | The list for picking an organization or a contact says `Nothing matches ""` when there are none yet, and when it couldn't be loaded | Fixed: it says "No organizations yet" or "No contacts yet", or what went wrong with "Try again" |
| 4 | Nit | The backend answers requests addressed to any host name, so a malicious website could reach it through the browser (DNS rebinding) | Fixed: it answers only to `localhost` and `127.0.0.1` |

## Still to check, by a person

- The four commands on a Mac and on Windows. So far they've only run on Linux (WSL).
- Someone who hasn't seen Accountable starts it from this file alone.
- The look of each screen, and a full walk-through, before the MVP is called done.
