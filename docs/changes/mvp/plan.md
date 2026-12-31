# Plan: building the Accountable MVP

How to build what `docs/spec.md` describes. The spec says what the MVP does and how it looks, and this plan doesn't repeat it. Numbers such as D4 and P5 are the spec's requirements. Read `docs/changes/mvp/intent.md`, the spec, `docs/TECH_STACK.md` and the `brand` skill first.

Library versions and the technical claims under Risks were checked on December 28, 2026.

## Files that change

Everything is new unless it says otherwise. Not touched: `README.md`, `.gitignore`, `.mcp.json` and `docs/mockups/`. `AGENTS.md` gets the test command later, in the Test stage.

### Root

| File | Purpose |
|---|---|
| `package.json`, `package-lock.json` | The npm scripts, with `frontend/` as a workspace. Holds `concurrently` and `@playwright/test` |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12 and the backend's packages. Builds with `uv_build` and `module-root = "backend"`, so `accountable` can be imported from anywhere |
| `scripts/dev.mjs` | What `npm run dev` runs. Uses only Node's own modules until the packages are installed |

The npm scripts:

| Script | Runs |
|---|---|
| `dev` | `node scripts/dev.mjs` |
| `seed`, `clear` | `uv run python -I -m accountable.commands seed` (or `clear`) |
| `test` | The four below, in this order, stopping at the first that fails |
| `test:types` | The TypeScript check, for `frontend/` and `e2e/` |
| `test:frontend` | Vitest, once, without watching |
| `test:backend` | `uv run python -I -m pytest` |
| `test:e2e` | Playwright Test |

Every Python command uses `python -I`. Risk 7 says why.

### Backend: `backend/`

| File in `backend/accountable/` | Purpose |
|---|---|
| `main.py` | The app. Prepares the database when it starts, and turns errors into the shape under "What the parts agree on" |
| `routes.py` | Every address in the spec's API table. Each one checks the fields, calls a rule and returns the result |
| `schemas.py` | The fields each request accepts, with the limits and messages from the spec's Fields table, and the shape of each response |
| `settings.py` | The database file's location |
| `clock.py` | `today()` and `now()`. Nothing else in the backend asks the computer for the date |
| `choices.py` | The fixed lists: the stages in order, with their usual probabilities and which are open, the contact statuses and the activity types. Every layer uses it, and it uses none of them |
| `rules/deals.py` | Add, edit, move and delete a deal. `change_stage` is the one function that applies D2 to D6 |
| `rules/organizations.py` | Add, edit and delete an organization, including tidying up its website address |
| `rules/contacts.py` | Add, edit and delete a contact |
| `rules/activities.py` | Log, edit and delete activities, and build timelines |
| `rules/dashboard.py` | Every figure and list on the dashboard |
| `db/tables.py` | The five tables, and a column type that stores times in UTC and gives them back with their time zone |
| `db/connection.py` | The connection settings, and one transaction for each request |
| `db/queries.py` | Reading and writing rows with SQLAlchemy Core |
| `db/sample_data.py` | The sample data, worked out from a given date |
| `db/setup.py` | The first start, `seed` and `clear`: creates or empties the tables and loads the sample data, in one transaction. `main.py` and `commands.py` both use it |
| `commands.py` | The command line for `seed` and `clear`, which only calls `db/setup.py` |

Tests are in `backend/tests/` and listed under Proof. The database is in `backend/data/`, which is created on the first start.

### Frontend: `frontend/`

| File | Purpose |
|---|---|
| `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `components.json` | Setup for Vite, Vitest, TypeScript and shadcn/ui |
| `public/favicon.svg` | The browser tab's icon: a Midnight "A" on Sea Green. Without one, Chrome logs an error |
| `src/main.tsx`, `src/App.tsx` | Start-up, and the addresses in the spec's Pages table |
| `src/index.css` | The brand's colors, fonts and sizes as the Tailwind theme, taken from the spec and `docs/mockups/shared/base.css` |
| `src/api/client.ts`, `types.ts`, `hooks.ts` | Calls to the API, the shapes it returns, and the TanStack Query hooks the pages use |
| `src/lib/format.ts` | Money, dates, times and percentages as text, and typed dollars as cents |
| `src/lib/stages.ts` | Each stage's color, and `applyStage`, which shows what a new stage does to a deal before it's saved: its probability, its close date and whether it's late (D2, D4, D5). The board and the deal form both use it |
| `src/lib/board.ts` | The board's totals, and `moveDeal`, which works out the board after a drop: the card's new place, with `applyStage` for the rest |
| `src/lib/schemas.ts` | The checks in the forms, with Zod |
| `src/lib/wording.ts` | The dashboard's opening line and the delete messages, including zero, one and many |
| `src/components/ui/` | The shadcn/ui components, added with its command line tool and restyled to the brand |
| `src/components/` | The shared components in the spec's table, and `StatusFilter`, one file each |
| `src/components/pipeline/` | `PipelineBoard`, `PipelineColumn`, `DealCard`, `BoardTotals` |
| `src/components/dashboard/` | The eight parts in the spec's Pages table |
| `src/pages/` | One file for each page in the spec's Pages table, and one for an address that doesn't exist |

Vitest tests sit beside the file they test, such as `board.test.ts`.

### End to end: `e2e/`

| File | Purpose |
|---|---|
| `playwright.config.ts`, `tsconfig.json` | Installed Google Chrome, 1440 by 900, one test at a time. Starts the app with `scripts/dev.mjs` |
| `fixtures.ts` | Loads fresh sample data before each test, and fails a test when the browser logs an error |
| `app.ts` | Starts and stops a separate copy of the app, for the restart tests |
| `*.spec.ts` | The tests listed under Proof |

### Documents

| File | Change |
|---|---|
| `docs/spec.md` | The nine points below, in phase 1 |
| `docs/TECH_STACK.md` | One line for `npm run clear`, in phase 1 |
| `docs/STATUS.md` | After each phase: what's done, and how to run the app |

Nine points where the build needs an answer that the spec doesn't give, or where checking showed that the spec should change:

| No. | Point | Decision | Why |
|---|---|---|---|
| 1 | The board in windows under 1440px | All six columns fit from 1280px. In a narrower window the whole page scrolls sideways, not the board | The drag-and-drop library doesn't support a scrolling column inside a scrolling board |
| 2 | The alternative drag-and-drop library | `@dnd-kit/react`, not `@dnd-kit/core` | `@dnd-kit/core` was last released in December 2024, so it's older than the library it would replace. `@dnd-kit/react` is its active successor, though still before version 1.0 |
| 3 | The date that comes back when a deal reopens (D5) | A deal from the API also has `expected_close_date`, which can only be read | The form and the board have to show that date before anything is saved |
| 4 | The highest value of a deal | $1,000,000,000 | Totals stay exact in the browser, and a mistyped number can't crash the backend |
| 5 | Cents in expected revenue | Shown in whole dollars, half a dollar rounded up. A deal's own value keeps its cents | The mockup does this, and $3,125.13 on a column heading adds nothing |
| 6 | "Not in the future" for an activity (T1) | The backend allows five minutes | The browser and the backend can have slightly different clocks, such as with Chrome in Windows and the backend in WSL |
| 7 | The probability of a Won or Lost deal (D3) | The field can't be changed in the form, and the backend sets 100% or 0% whatever it's sent | The spec gives the rule but not what happens to a different number |
| 8 | The dashboard with no records at all (A6) | The opening line becomes "Add your first deal to see how sales are going.", with the buttons "Add deal" and "Add contact". Each panel stays in place with a short message of its own | "You're up to date." would be odd in an empty CRM |
| 9 | Dropping a card above one that has since left the column | The backend refuses with a message, and the board loads again | It can happen with two tabs open |

### What the parts agree on

**Settings**, all optional:

| Environment variable | Default | In the tests |
|---|---|---|
| `ACCOUNTABLE_DB` | `backend/data/accountable.db` | A temporary file for pytest, `e2e/tmp/` for Playwright |
| `ACCOUNTABLE_API_PORT` | 8000 | 8100, and 8101 for the restart tests |
| `ACCOUNTABLE_WEB_PORT` | 5173 | 5273, and 5274 for the restart tests |

**JSON:**

- Names are in `snake_case`. Money is whole cents, in fields ending `_cents`. Dates are `2026-12-28`, and times are UTC ending in `Z`.
- Stages, statuses and activity types are stored and sent as the words on screen: `Negotiation`, `Customer`, `Call`.
- POST returns 201 and the record. PATCH takes only the fields that changed, `null` empties an optional field, and it returns the record. DELETE returns 204.
- Every error is `{"message": "...", "fields": {"close_date": "..."}}`, in words that can be shown to the user. `fields` is empty when the problem isn't with a field.

| Response | Fields |
|---|---|
| Stages | A list in pipeline order, each with `name`, `probability` and `is_open` |
| Organization | `id`, `name`, `website`, `industry`, `notes`, `contact_count`, `open_deal_count` |
| Contact | `id`, `name`, `email`, `phone`, `job_title`, `status`, `organization_id`, `organization_name` |
| Deal | `id`, `name`, `organization_id`, `organization_name`, `main_contact_id`, `main_contact_name`, `stage`, `value_cents`, `probability`, `close_date`, `expected_close_date`, `is_late`, `position` |
| Timeline entry | `kind` (`activity` or `stage_change`), `id`, `at`, `contact` and `deal` (each an `id` and `name`, or `null`). An activity adds `type`, `description`, `follow_up_date`, `done` and `is_overdue`. A stage change adds `from_stage` and `to_stage`. Adding or editing an activity returns one of these |
| One organization | The organization, with `contacts` and `deals` |
| One contact | The contact, with `deals`, `timeline` and `activity_count` (only their own, for X2) |
| One deal | The deal, with `timeline` and `activity_count` |
| Dashboard | `is_empty`; `due_today`, `overdue` and `late` (the counts in the opening line); `attention` (`overdue`, `today`, `coming_up`); `figures` (B3); `months` (12 of `month`, `revenue_cents`, `deals_won`); `funnel` and `open_by_stage` (each stage with its figures); `recent` (10 timeline entries) |

## Order of work

Nine phases. The two riskiest pieces, starting the app and drag and drop, come first. After phase 4 the backend is complete, and each later phase finishes a part of the app that can be used.

| Phase | Result | Requirements |
|---|---|---|
| 1. An app that starts | One command opens an empty app in the brand's look, and `npm test` works | A1, A2, commands |
| 2. Drag-and-drop trial | A decision on the library | P2, P3, P7, A8 |
| 3. Data and rules | The database, the deal rules, and the seed and clear commands | D2 to D9, X1 to X4, S1 to S6, Fields |
| 4. The API | Every address, including the dashboard's figures | T2, T3, B1 to B10, A5, A7, A9 |
| 5. Tables and forms | Organizations, contacts and deals can be added, found, edited and deleted | L1 to L6, A3 to A5, C1, O2 |
| 6. Record pages | Each record's page, with activities and timelines | O1, C2, D1, T1 to T5, A7 |
| 7. Pipeline | The full board | P1 to P7, D9 |
| 8. Dashboard | The full dashboard | B1 to B11 |
| 9. Finish | Empty screens, keyboard, speed, offline and a full walk-through | A6, A8, L6, success criteria |

**Every phase ends the same way:** its tests from Proof are written and `npm test` passes, the new screens have been opened in Chrome and looked at with nothing in the console, and `docs/STATUS.md` is up to date. Don't commit, because the user does that.

### Phase 1: An app that starts

1. Add the nine points above to `docs/spec.md`, and `npm run clear` to `docs/TECH_STACK.md`.
2. Set up the backend with one address, `/api/stages`, and the frontend with the brand's theme, the fonts, `AppShell` and an empty page at each address.
3. Write `scripts/dev.mjs`. In order, it:
   - checks for Node.js 24 or later and uv, and says how to install what's missing
   - runs `npm install` if packages are missing or the lock file has changed, and `uv sync`
   - checks that both ports are free, and if not, names the port and the setting that changes it
   - starts both servers on `127.0.0.1` with `concurrently`, and stops both if either one stops
   - prints `Accountable is running. Open http://localhost:5173` once the page and the API both answer
4. Set up Vitest, pytest and Playwright with one test each, and the `test` scripts.

Done when: a fresh clone starts with `npm run dev`. The address opens from Chrome in Windows as well as in WSL. Ctrl+C frees both ports, and the app starts again straight away.

### Phase 2: Drag-and-drop trial

Build `PipelineBoard`, `PipelineColumn` and `DealCard` with fixed data, in the chosen mockup's layout, with 22 cards in Won. Phase 7 finishes these files, so this isn't thrown away.

- Each column scrolls by itself, and nothing around it has `overflow: auto` or `scroll`. The mockup's board does, so don't copy that part. Columns shrink to about 180px.
- The board keeps its own copy of the cards and changes it the moment a card is dropped. TanStack Query's copy changes too late, and the card jumps back for a moment.
- A card is a link: a click or Enter opens the deal, and Space lifts it.

It passes when all of this works in Chrome, at 1280 and 1440 wide:

- A card can be dropped at the top, middle and end of another column and of its own, and into an empty column.
- A long column scrolls while a card is held near its edge.
- Nothing jumps or flashes after a drop when saving takes a second.
- Space, the arrow keys, Space and Escape lift, move, drop and cancel.
- The console has no errors or warnings, with React's strict mode on.

If something fails and has no simple fix, switch to `@dnd-kit/react`, run the same list, and record the change in the spec before going on.

### Phase 3: Data and rules

1. The tables and the connection. Three details matter:
   - Open connections with `autocommit=False`, so creating the tables and loading the sample data is one transaction. An interrupted first start then leaves nothing behind.
   - Switch on the links between tables using the code in SQLAlchemy's documentation for that mode. The shorter, common version does nothing here and gives no error.
   - `seed` drops and creates the tables inside the file. It never deletes the file, because Windows refuses while the app is running.
2. The rules for deals, tests first. `change_stage` takes the deal, the new stage, the place in the column, and any probability or close date the user chose.
3. Adding, editing and deleting organizations, contacts and activities. A website gets `https://` if it has no scheme, and any scheme other than `http` or `https` is refused.
4. The sample data. Start from the 15 organizations, 45 deals and follow-ups in `docs/mockups/shared/data.js`, which already meet the counts for those, and add contacts, activities and stage changes. Won deals are placed by months back and day of the month, everything else by days from today. A date this month is never later than today.
5. The first start, `seed` and `clear`, all in `db/setup.py`.

### Phase 4: The API

1. The lists, the single records, add, edit, delete, and the move.
2. Activities and timelines.
3. The dashboard. Work out every figure from the rows each time, with nothing stored.
4. One shape for every error, with messages in plain English.

### Phase 5: Tables and forms

Build Organizations completely first, as the pattern: the table, the form, the delete message, the short messages after a save, and what happens when a save fails. Then Contacts with the status filter, then Deals.

- The address holds `q`, `sort`, `dir` and `status`. Typing in the search replaces the address instead of adding to the browser's history, so Back leaves the page.
- Rows with the same value in the sorted column keep the table's first order.
- A form sends only what changed. When a stage is picked in the deal form, the probability, the close date and the date's label change at once (D2, D4, D5), using `applyStage`.
- Dates and times use the browser's own date fields, which work with the keyboard and need no library.

### Phase 6: Record pages

The three record pages, `LinkedRecords`, `ActivityForm` and `Timeline`. Editing and deleting reuse phase 5's forms and dialogs.

### Phase 7: Pipeline

1. Connect the board to the deals list, and add the totals, the Add buttons and the "Late" badges.
2. `moveDeal` works out the board after a drop, using phase 5's `applyStage` for the stage, probability, close date and whether the deal is late. Saves are sent one at a time, in order. After the last one the board loads again and replaces its own copy.
3. When a save fails, show a message and load the board again.

### Phase 8: Dashboard

1. The opening line, Needs attention with its done buttons, the four figures and Recent activity.
2. The four charts with Recharts. Each also has a table of its figures that's hidden from view, for screen readers and for the tests.
3. The layout: one screen from 720px high, and a page that scrolls below that.
4. Put it beside the mockup at 1440 by 900 and at 1280 by 720, and fix what differs.

### Phase 9: Finish

1. Empty screens on every page, checked after `npm run clear`.
2. The whole app with only the keyboard.
3. The tables with 1,000 contacts.
4. Starting and using the app with the network off, after the first start.
5. The full walk-through under "Checks by hand".
6. The final `docs/STATUS.md`: the four commands, how to start for the first time, and a reminder to run `npm run seed` on the day of a demo (S6).

## Risks

Most serious first.

| No. | Risk | What the plan does |
|---|---|---|
| 1 | **Drag and drop.** `@hello-pangea/dnd` was last released in February 2025. Its documentation rules out a scrolling column inside a scrolling board, which is how the mockup is built. It also has an open bug: with TanStack Query, a dropped card jumps back for a moment (issue 424). | Phase 2 tries it in the real layout before anything depends on it, with both workarounds and a named alternative. |
| 2 | **The deal rules exist twice.** The backend decides, but the board and the form have to show the result before it answers (P5, D2). If the two drift apart, figures change after a second or so. | The frontend's copy is one function, `applyStage`, which the board and the form share. The backend's answer always replaces it. A test compares the board just after a drop with the board after a refresh. |
| 3 | **Dates.** Month ends, the first of the month and leap days break figures such as "won this month" on some days only. | All dates come from `clock.py`. The sample data and the dashboard are tested on nine awkward dates. |
| 4 | **Tests or commands damage real data.** `seed` deletes everything, and the tests run it often. | Every test names its own database file. The test helpers refuse to run if that file is the real one, and a test checks this. |
| 5 | **An empty app after a bad first start.** If the tables were created and loading the sample data then failed, the next start would find tables and stay empty for good. | Both happen in one transaction. A test interrupts it. |
| 6 | **Links between tables aren't enforced.** With this connection mode, the usual way of switching them on has no effect and gives no error. A trial on this computer accepted a row that pointed to a record that didn't exist. | Phase 3 uses the documented version, which refused the same row. A test keeps it that way. |
| 7 | **Other Python packages on this computer.** ROS is set up in the shell here and puts its packages on Python's path. pytest loads its plugins and crashes before running a test. | Every Python command uses `python -I`, which ignores that path. Tried here: pytest and the backend both work with it. |
| 8 | **New major versions.** TanStack Table 9, React Router 8, TypeScript 7 and Vitest 5 differ from most examples, and Table 9 renamed its main hook. | Read the current documentation before using each one. The lock files fix the versions. |
| 9 | **jsdom needs Node.js 24.15.** The computer has 24.14.1, and the stack allows any 24. | Vitest uses `happy-dom`, which works with Node.js 20 and later. |
| 10 | **Chrome logs every failed request as an error,** so tests of a refused save or a missing record would fail for doing their job. | A test can name the error it expects. Any other error still fails it. |
| 11 | **A dense dashboard.** Four charts and two lists on one screen can get cramped at 1280 by 720, or with long names and large amounts. | Phase 8 checks both sizes, with long names and values in the millions. |
| 12 | **Mac and Windows aren't tested here.** Stopping the servers cleanly is the part most likely to differ on Windows. | The scripts use Node and `concurrently`, with no shell commands. Someone has to try the four commands on each system before the MVP can claim to work there. |
| 13 | **Polish runs out of time,** because it's the last thing done and it matters most to the intent. | The look is set up in phase 1, and every phase ends by looking at its screens. |

Decided against:

- **Changing the tables without losing data.** Until there's real data, `npm run seed` rebuilds them. That has to change before anyone relies on Accountable.
- **An address in the API for resetting the data in tests.** It would be a way to delete everything in the real app. The tests run the same `seed` command as the user.
- **Running the end-to-end tests side by side.** One app and one database are simpler. If the tests become too slow, each worker can have its own copy, because the ports and the file are already settings.
- **Generating the frontend's types from the API.** There are about ten shapes, and the end-to-end tests would show a mismatch.
- **Code style checks and test coverage targets.** They aren't in the stack document, and the app doesn't need them to work.

## Proof

`npm test` runs the type check and every test below, and fails if any of them fails. It needs Node.js, uv and Google Chrome, and nothing else running.

### Backend unit tests: pytest

Each test gets its own temporary database and a fixed date.

| File | What it proves |
|---|---|
| `test_deals.py` | **Stages (D2 to D6):** a new stage sets its usual probability, and a probability set by hand stays until then. Won is 100% and Lost 0%, whatever is sent. Moving to Won, to Lost, and from one to the other sets today as the close date. Reopening brings back the expected date, and the deal is late at once if it has passed. A win makes the main contact a customer, a different main contact on a won deal becomes one too, and reopening doesn't undo it. |
| | **Same result either way (D9):** each stage change gives the same deal through a move and through an edit. |
| | **Dates (D7, D8):** a closed deal's date can't be after today. A deal expected yesterday is late, one expected today isn't, and a closed one never is. |
| | **Places (P2, P6):** a card lands at the top, in the middle and at the end, in its own column and in another. New deals, and deals whose stage was edited, go to the top. Places always count up from 0 with no gaps, including after a delete. A card can't be placed above one from another column. |
| | **History (T2):** each stage change adds one entry. Adding a deal, and moving within a column, add none. |
| `test_deleting.py` | **Deleting (X1 to X4):** what goes and what stays for each kind of record, with the counts for the message. If a delete fails partway, nothing changes. |
| `test_fields.py` | **Fields:** every rule in the spec's table, at the limit and just past it, with the right field named. Spaces are removed. `harborfoods.com` gets `https://`, and `javascript:` and `mailto:` are refused (O2). An edit changes only the fields it was sent, and the last of two edits wins (A9). |
| `test_activities.py` | **Timelines (T3):** newest first. A contact's includes the activities and stage changes of the deals where they're the main contact now, and drops them when that changes. |
| | **Follow-ups (T1, T4, T5):** done and not done, editing, removing the date, and a time in the future is refused. |
| `test_dashboard.py` | **Figures (B3 to B9):** each one against a small set of records with totals worked out by hand. The funnel covers a won deal, a lost one, one that skipped stages, one added as Lost and one reopened. |
| | **Lists (B1, B2, B8):** each group's contents and order, the edge between overdue, today and coming up, the counts, and the 10 newest entries. |
| | **Awkward dates:** January 1, January 31, February 28, February 29, March 1, March 31, April 30, December 1 and December 31. |
| `test_sample_data.py` | S1 to S5 on the same nine dates: the counts, a win in each of the 12 months including this one, 3 or 4 late deals, the follow-ups, the same data every time, and every rule kept. |
| `test_database.py` | The first start loads the sample data, and later starts leave the data alone. An interrupted first start leaves nothing, and the next one works. A cleared database stays empty. `seed` works while another connection is open. A link to a missing record is refused. The tests aren't using the real file. |
| `test_api.py` | Every address answers with the agreed shape. A missing record gives 404, and a broken rule gives 422 with the field's name and a readable message (A5, A7). |

### Frontend unit tests: Vitest

| File | What it proves |
|---|---|
| `lib/format.test.ts` | Money with and without cents, `$1.2M`, dates and times, and rounding. Typed amounts such as `12,500.50` become exact cents, and nonsense is refused. |
| `lib/stages.test.ts` | **`applyStage` (D2 to D5, D8):** to each stage, to Won and Lost, from one to the other, and reopened with a date that has passed and one that hasn't. |
| `lib/board.test.ts` | **Totals (P4):** the board's cover open deals only, and each column has its own, exact with awkward cents. **`moveDeal` (P5):** within a column, to another, to the ends and into an empty one. |
| `lib/schemas.test.ts` | The checks in all four forms: what's required, the limits, and the messages. |
| `lib/wording.test.ts` | The opening line (B1) and the delete messages (X1 to X4) with none, one and many. |
| `components/RecordTable.test.tsx` | Sorting both ways, empty values last, stages in pipeline order, search ignoring case across the right columns, and "Clear search" (L1 to L3). |
| `components/DealForm.test.tsx` | Picking a stage changes the probability, the date and its label. Won and Lost lock the probability. A refused save shows the message beside its field and keeps what was typed (A3, D2, D9). |
| `components/Timeline.test.tsx` | Both kinds of entry, the deal's name on a contact's timeline, and no Edit or Delete on a stage change (T2, T3). |

### End-to-end tests: Playwright

Each test starts from fresh sample data, in the installed Chrome, and fails if the console logs an error it didn't name.

| File | What it proves |
|---|---|
| `start.spec.ts` | With no database, `npm run dev` opens on a dashboard with data. A change is still there after the app is stopped and started. After `clear` it stays empty through a restart, and `seed` brings the sample data back. |
| `navigation.spec.ts` | The five sections in order, with the current one marked (A1). Refresh and Back work on a table with a search and a sort, and on a record (A2, L5). An unknown record says so and links back (A7). With the backend unreachable, "Try again" appears and works (A5). |
| `organizations.spec.ts` | Add with only a name, search, sort, edit, open the page and its links, and delete with real numbers in the message. The contacts and deals stay (O1, O2, X1, L4, A4). Each change is still there after a refresh. |
| `contacts.spec.ts` | The same for contacts, and each filter's count and rows, with a search as well (C1, C2, X2). |
| `deals.spec.ts` | The same for deals. Win a deal in the form: its date, its probability and its contact's status change. Reopen it, and the old date is back (D1 to D6, D8, X3). |
| `pipeline.spec.ts` | Drag a card to another column, higher in its own, and into Won, by mouse and by keyboard (P2, P3, A8). The totals change while the save is held back (P5), and the board is the same after a refresh. A failed save puts the card back with a message (A5). Add a deal in a column (P6). The Won column scrolls with its heading in view (P7). Cards show what they should and open the deal (P1, D8). |
| `activities.spec.ts` | Log a call with a follow-up on a contact and on a deal, find it in both timelines, edit it, mark it done and back, and delete it (T1 to T5, X4). A stage change appears by itself. |
| `dashboard.spec.ts` | Mark a deal won and add a follow-up: the opening line, the figures, the charts' tables and the lists all change (B1 to B9). The open pipeline and expected revenue match the board (B10). At 1440 by 900, and at 1280 by 720, everything in B11 is visible and the page doesn't scroll. |
| `empty.spec.ts` | After `clear`, every page says what belongs there, its button adds the first record, and nothing breaks (A6). |
| `large.spec.ts` | With 1,000 contacts, added through the API, the table shows them all, and a search or a sort shows its result within a second (L6). |

Drags use small mouse steps, because the library ignores a jump straight to the target.

### Checks by hand

Tests can't settle these, so a person does them in phase 9, using Chrome:

- A salesperson's day, from start to finish: open the dashboard, work through what needs attention, add an organization, a contact and a deal, log a call with a follow-up, move the deal through to Won, and see it on the dashboard. Then every section and every action in the success criteria, with the console open.
- Each screen by eye against the brand skill and the mockup's screenshots, at 1440 by 900 and 1280 by 720, with sample data and empty.
- The whole app with only the keyboard, and with reduced motion switched on.
- Offline: network off, start the app, open every page, and see that the fonts are right.
- Someone who hasn't seen Accountable starts it from `docs/STATUS.md` alone.

### Success criteria

| Criterion in the intent | Proof |
|---|---|
| 1. Start with one command | `start.spec.ts`, `test_sample_data.py`, and a new person following `docs/STATUS.md` |
| 2. Add, find, sort, edit and delete; reset and clear | `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts`, `start.spec.ts`, `empty.spec.ts` |
| 3. Filter contacts, see linked records | `contacts.spec.ts`, `organizations.spec.ts` |
| 4. The pipeline | `pipeline.spec.ts`, `test_deals.py`, `board.test.ts` |
| 5. Timelines and follow-ups | `activities.spec.ts`, `test_activities.py`, `test_dashboard.py` |
| 6. The dashboard's figures match the data | `dashboard.spec.ts`, `test_dashboard.py` |
| 7. Sharp, on brand, visually stunning | By hand |
| 8. Used end to end in a real browser | By hand |
