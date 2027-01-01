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
| `npm test` | Runs the type checks and all the tests, on a database of their own, and fails if any fails, a `test.only` was left in or unit test coverage is under 80%. Needs Google Chrome |
| `npm run check` | Runs `npm test` and checks the formatting, the code and for leaked secrets. Needs Google Chrome and [gitleaks](https://github.com/gitleaks/gitleaks#installing) |
| `npm run check:quick` | The same without the end-to-end tests, in under a minute |
| `npm run format` | Fixes the formatting |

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
- Checks: `npm run check` enforces the formatting, lint, complexity, types, secrets and test coverage. What it found is fixed.
- Hooks: every commit formats the staged files, then runs lint, types and gitleaks, so committing needs gitleaks. `npm install` or `npm run dev` sets this up. Claude Code runs `npm run check:quick` when it finishes a turn, can't edit `.env`, and is stopped from running Python without uv in the usual ways. `npm run test:hooks` tests that last one.
- CI: on every push to any branch, GitHub scans the repo for secrets, then runs `npm run check:quick`. The end-to-end tests run only on your own computer, in `npm run check`, so run it before each merge.
- Improvement step: `AGENTS.md` points to `docs/IMPROVE.md`, which improves the harness at the end of each change. It keeps a list of mistakes seen once, so that a second time is noticed.
- Dark mode: a button at the bottom of the sidebar switches the mode, and the browser remembers it. Every color is a token in `frontend/src/index.css`, with a light and a dark value. End-to-end tests check the button and the contrast in dark mode. Light mode was compared before and after on 98 screens, and only the button differs. Screenshots of both modes are in `docs/changes/dark-mode/`.
- Subagents: `reviewer` reviews a change against `docs/REVIEW.md`, and `ui-check` checks the running app in the browser. The hook that lets the reviewer run only commands that read works once Claude Code trusts this folder.

## Found in review

The `mvp` branch was reviewed against `docs/REVIEW.md` on December 29, 2026. Each fix has a test.

| No. | Severity | Issue | Status |
|---|---|---|---|
| 1 | Important | On the pipeline, "Try again" loads only the deals. If the stages failed to load too, the page goes blank, with no message (A5) | Fixed: it loads both, and says so when either fails |
| 2 | Important | "Add deal" and "Edit" on a deal do nothing, with no message, when the stages can't be loaded (A5) | Fixed: a dialog says so and offers "Try again" |
| 3 | Nit | The list for picking an organization or a contact says `Nothing matches ""` when there are none yet, and when it couldn't be loaded | Fixed: it says "No organizations yet" or "No contacts yet", or what went wrong with "Try again" |
| 4 | Nit | The backend answers requests addressed to any host name, so a malicious website could reach it through the browser (DNS rebinding) | Fixed: it answers only to `localhost` and `127.0.0.1` |

The `dark-mode` branch was reviewed on December 31, 2026.

| No. | Severity | Issue | Status |
|---|---|---|---|
| 1 | Nit | When the mode is switched, the pipeline's columns, the buttons and the fields fade for about 150ms while the rest changes straight away (A10). No test covers it | Open |
| 2 | Nit | In dark mode, a menu opened in a dialog has the dialog's color, so its edge hardly shows. The spec gives both the same color | Open |
| 3 | Nit | The spec says focus outlines have a contrast of at least 3:1. In light mode, the one around the pipeline's Add button has 2.87:1 on Negotiation and 2.95:1 on Won | Accepted: the spec now has the exception |
| 4 | Nit | When the browser refuses to store the mode, the button still works and the choice isn't remembered. The spec doesn't say so | Accepted: the spec now says so (A10) |

The commit "Deploy: harness improved" was reviewed on January 1, 2027.

| No. | Severity | Issue | Status |
|---|---|---|---|
| 1 | Important | The hook that makes Python go through uv blocks commands that only mention Python or pip in quotes or a heredoc, such as a search or a commit message | Fixed: it leaves out quoted text, heredocs and comments. It has tests |
| 2 | Important | The same hook misses common ways to run Python directly, such as by its full path, as `python.exe` or after `timeout 60` | Fixed: it finds the program behind a path, a wrapper or a shell keyword. It has tests |
| 3 | Important | The dark mode plan accepts two differences from the spec that the spec doesn't mention, which breaks a rule in `AGENTS.md` | Fixed: both are in the spec, as nits 3 and 4 above say |
| 4 | Nit | If the same hook crashes, the command runs unchecked. The hook that protects `.env` blocks it instead | Open |

## Found while adding the checks

Each fix has a unit test and a browser test, except the last, which has a unit test only.

| No. | Issue | Status |
|---|---|---|
| 1 | On the pipeline, when a move was saved but the board couldn't be loaded again, the card went back while the message said it had moved (A5) | Fixed: the card stays where it was saved |
| 2 | A delete that couldn't load its numbers had no "Try again" (A5) | Fixed: "Try again" is in the place of "Delete" until they're loaded |
| 3 | On the sales funnel, the left and right arrow keys went the wrong way, and up and down did nothing (A8) | Fixed: down and right go down the funnel, up and left go back up |
| 4 | When the backend refused a field and also something that isn't in the form, only the field's problem was shown (A3) | Fixed: the other one is shown below the fields |

## Still to check, by a person

- The four commands and the hooks on a Mac and on Windows. So far they've only run on Linux (WSL).
- Someone who hasn't seen Accountable starts it from this file alone.
- The look of each screen, and a full walk-through, before the MVP is called done.
