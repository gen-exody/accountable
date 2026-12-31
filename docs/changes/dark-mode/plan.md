# Plan: dark mode

How to build the dark mode that `docs/spec.md` describes, mainly in A10, Colors, Charts, and Light and dark mode. This plan doesn't repeat the spec's color values. Read `docs/changes/dark-mode/intent.md`, the spec, `docs/STANDARDS.md` and the `brand` skill first.

Only the frontend changes. The backend, the API and the database stay as they are.

What this plan says about how the app and the tools behave was tried on this computer on December 31, 2026.

## Files that change

### Frontend: `frontend/`

| File | Change |
|---|---|
| `src/index.css` | Every color as a token, with its light value on `:root` and its dark value on `.dark`. Also `color-scheme` for each mode, so scrollbars and date pickers follow |
| `index.html` | A short script in the head that puts the class `dark` on `<html>` if that's the stored choice, and a link to `src/index.css`. Risk 3 says why |
| `src/main.tsx` | No longer imports `index.css` |
| `src/lib/mode.ts` | New. Reads the current mode from `<html>`, and switches it: the class first, then the browser's local storage |
| `src/components/AppShell.tsx` | The button at the bottom of the sidebar, with the sections' style and a moon or sun icon. The sidebar uses the fixed Midnight |
| `src/lib/stages.ts` | The stages' colors and tints point to tokens. No hex values, and no mixing with white |
| `src/components/pipeline/PipelineColumn.tsx`, `DealCard.tsx` | Column, highlight and probability bar tints from tokens. A card being dragged gets the raised surface |
| `src/components/dashboard/RevenueChart.tsx`, `OpenPipelineChart.tsx`, `ChartPanel.tsx` | The line, its fill, its points, the bars' tint, the hover band and the figures on hover, from tokens |
| `src/components/ContactStatusLabel.tsx`, `StatusFilter.tsx`, `ActivityForm.tsx`, `DoneButton.tsx`, `Timeline.tsx`, `FormDialog.tsx`, `RecordPicker.tsx`, `RecordTable.tsx`, `dashboard/NeedsAttention.tsx` | The right token in place of `ink`, `alert` or a hex value, as in the table below |
| `src/components/ui/button.tsx`, `dialog.tsx`, `alert-dialog.tsx`, `popover.tsx`, `select.tsx`, `sonner.tsx` | The same |

`SalesFunnel`, `DealsWonChart`, `StageLabel` and `LateBadge` already use what they need. The other `ui/` files follow through the shadcn/ui token names.

### Tokens

Some tokens do two jobs today, which only works in light mode. They're split:

| Today | Becomes | Where |
|---|---|---|
| `ink` as text | `ink`, which changes with the mode | Everywhere |
| `ink` as a background with white text | `inverse` and `on-inverse`, with a third for the smaller text on it (Sea Mist in light mode, Midnight in dark mode) | Messages, figures on hover, the picked filter and activity type, the column's Add button on hover |
| `ink` as the sidebar, and as text on Sea Green or Marigold | `midnight`, the same in both modes | Sidebar, main button, current section, Done tick, "Today" badge |
| `ink` in shadows and behind a dialog | `shadow` and `overlay` | Dialogs, menus, messages, a dragged card |
| `alert` as text or an outline | `alert-ink`. The shadcn/ui name `destructive` points to it | Problems with a field, overdue dates, fields with a problem |
| `alert` as a background | `alert`, the same in both modes | Delete button, badges, error messages |
| `panel` for what floats | `raised`. The shadcn/ui name `popover` points to it | Dialogs, menus, a dragged card |

Each stage has a token for its color and for its column's share of that color. Column tints are mixed with `panel`, which is white in light mode and black in dark mode, so one formula does both.

The spec doesn't give these values. The light ones are what the code has today:

| Token | Light mode | Dark mode |
|---|---|---|
| Grid lines | `#DFE7EA` | `#1C3842` |
| Picked row in a menu (`accent`) | `#E3F1F5` | `#17465A` |
| Lead status, and buttons on hover (`secondary`) | `#E3EBED` | `#23444F` |
| Main button on hover | `#05C493` | The same |
| Delete button on hover | `#BB1039` | The same |
| Column under a dragged card, as a share of the stage's color | 42%, Lost 85% | 10 points more than the column's usual share |
| Total bar in the open pipeline | 28% | 42% |
| Rest of the probability bar on a card | 26% | 42% |
| Band behind a bar on hover | Midnight at 5% | Sea Mist at 10% |
| Scrollbar in the two lists | Sea Mist | `#456C79` |
| Shadows | Midnight | Black |
| Tick in a message | Sea Green | `#037D5D` |

White text on red, and white in the sidebar, stay as they are in both modes.

### Tests and documents

| File | Change |
|---|---|
| `frontend/src/lib/mode.test.ts` | New |
| `frontend/src/components/AppShell.test.tsx` | The button |
| `e2e/dark-mode.spec.ts` | New |
| `e2e/contrast.ts` | New. Finds text on the screen with too little contrast |
| `e2e/start.spec.ts` | The choice is kept through restarts, `clear` and `seed` |
| `package.json`, `package-lock.json` | `axe-core` as a development dependency. Risk 5 makes the case |
| `docs/TECH_STACK.md` | `axe-core` in the line on end-to-end tests |
| `docs/STATUS.md` | What's done |
| `docs/changes/dark-mode/` | `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png`, at 1440 by 900 |

`docs/spec.md` already describes the result. Change it only if the build shows that it's wrong, and tell the user.

## Order of work

Each phase ends with `npm run check:quick`, and with the app working.

### Phase 1: a way to prove light mode hasn't changed

1. Put the old frontend beside the new one: `git archive d572ffa frontend`, unpacked into `tmp/before/`, which Git ignores. Start it with Vite on a port of its own, set to the same backend port as the new one.
2. Write a one-off script in `tmp/` that opens the same screen in both, takes a screenshot of each and compares them. It hides the new button. It isn't committed.
3. Cover every page, the empty screens, a form with problems, the delete dialog, an open menu, an open list you can search, a message, an error message, figures on hover, a dragged card, a hovered row and the keyboard focus. Both sides share the data, so where a step saves something, undo it before the other side does the same.
4. Run it before changing anything. Every pair has to be identical.

Use a throwaway database and spare ports through the three `ACCOUNTABLE_` variables, never the real database.

### Phase 2: every color a token, light mode only

1. Add the tokens to `index.css` with their light values, and split the ones that do two jobs.
2. Move the components, the charts and `stages.ts` over to them.
3. Link the stylesheet in `index.html` and take the import out of `main.tsx`. Check that a change to a class still shows without a refresh.
4. Run the comparison. Nothing is allowed to differ.

### Phase 3: the mode and its button

1. Write `mode.ts` and the script in `index.html`, with `mode.test.ts`.
2. Add the button to `AppShell`, with its test.
3. Add the dark values.
4. Write the end-to-end tests for A10, and add to `start.spec.ts`.

### Phase 4: contrast, and a look at every screen

1. Add `axe-core`, and write `contrast.ts` and its tests.
2. Fix what they find by changing tokens, not single components.
3. Look at each screen from phase 1 in dark mode, at 1440 by 900 and 1280 by 720.

### Phase 5: finish

1. Run the comparison one last time, with only the button hidden, then look at the button in light mode.
2. Save the four screenshots.
3. Update `STATUS.md` and `TECH_STACK.md`.
4. Run `npm run check`.
5. Stop the old frontend and delete `tmp/`.

## Risks

Most serious first.

| No. | Risk | What the plan does |
|---|---|---|
| 1 | **A token used for two things.** Changing only today's tokens to dark values left Sea Mist text on Sea Green, a pale sidebar, and pale columns and status labels with pale text. Shadows would glow, and error messages would have Midnight text on red (2.4:1). | Phase 2 splits the tokens before any dark value exists. |
| 2 | **Light mode changes by accident,** because phase 2 touches most components. | The comparison runs after phase 2 and again at the end. Old and new share one backend and database, so the dates always match. Screenshots saved on one day wouldn't match the next, because the sample data moves with the date. Tried on four pages: identical to the byte. |
| 3 | **A white flash when a page opens in dark mode.** The stylesheet is loaded by `main.tsx` today, so the page has no background until the JavaScript has run. A script that sets the mode early wouldn't be enough. | `index.html` links the stylesheet, so the browser waits for it before it draws. Tried: the background is there before `main.tsx` runs. A test holds `main.tsx` back and checks. |
| 4 | **The contrast test misses text.** axe ignores the color of text in charts: it accepted near-white labels on white. It also can't judge text that's partly hidden, which was 73 pieces on the dashboard. | `contrast.ts` checks chart text itself, with axe's own contrast function. The dashboard is checked in a 2,600px high window, where nothing but chart text is left undecided. While a list is open, only the list is checked, because it covers what's behind it. Anything else axe can't judge fails the test, apart from empty fields and single characters. |
| 5 | **A new dependency.** The intent asks for a case. The user has agreed to this one. | `axe-core` is the standard tool for this, and it read the mixed column colors correctly. The lint plugin already installs it (4.14.1), so nothing new is downloaded, and it's never part of the app. The alternative is our own code to work out what's behind each piece of text. |
| 6 | **Something stays light in dark mode.** A white dialog with Midnight text would pass the contrast test. | A test checks that each kind of surface changes color, and phase 4 looks at every screen. |
| 7 | **The order of the styles changes** when the stylesheet is linked, because Sonner adds its own from JavaScript. | The comparison includes a message and an error message. |
| 8 | **Unreliable tests.** Buttons fade between colors for 150ms, so a color read just after a switch can be halfway. | Contrast tests store the choice before the page opens, instead of clicking the button. |
| 9 | **The browser refuses to store the choice,** such as with all site data blocked. | The switch changes the screen first and stores second, so it still works. It just isn't remembered. |

Known and left alone: in light mode, the focus outline around the Add button has a contrast of 2.87:1 on Negotiation's column and 2.95:1 on Won's, where the spec asks for 3:1. Light mode mustn't change here.

Decided against:

- **Tailwind's `dark:` styles.** They'd scatter each color over the components, and without extra setup they follow the computer's setting.
- **A theme library.** The mode is one class and one stored word.
- **Changing other open tabs at the same time.** The spec doesn't ask for it. They change when they're refreshed.
- **Comparing light mode with saved screenshots in `npm run check`.** Fonts are drawn differently on each system, so it would fail for no real reason.

## Proof

`npm run check` passes, with the tests below in it. No existing test changes what it checks.

### Unit tests: Vitest

| File | What it proves |
|---|---|
| `lib/mode.test.ts` | It's light when nothing is stored. Switching changes the page and stores the choice, and switching back does too. |
| `components/AppShell.test.tsx` | The button says "Dark mode", and "Light mode" after a click. On a page that opens in dark mode it says "Light mode" from the start. The navigation still has its five sections, in order (A1). |
| `lib/stages.test.ts` | Not changed, and still passes. |

### End-to-end tests: Playwright

| File | What it proves |
|---|---|
| `dark-mode.spec.ts` | **The button (A10):** the first visit is light, with the computer set to dark. The button is on every page, and works by mouse and by keyboard (A8). The choice is still there after a reload, in both directions. |
| | **Nothing typed is lost (A10):** half an activity is typed on a contact's page, the mode is switched, and the text is still there. |
| | **No flash (A10):** with dark mode stored and `main.tsx` held back, the page's background is already dark. |
| | **Everything follows (A10):** the page, a panel, a pipeline column, a card, a dragged card, a dialog, a menu, a message, the figures on hover and the revenue chart's fill all have a different color in dark mode. |
| | **Contrast in dark mode:** text has at least 4.5:1, or 3:1 when it's large, on every page and in each state from phase 1. Outlines of fields, with and without a problem, and the focus outline have at least 3:1. |
| `start.spec.ts` | Dark mode is still on after the app is restarted, and after `clear` and `seed` (A10). |

### Checks by hand

| Check | Passes when |
|---|---|
| Light mode before and after, in phase 5 | Every pair of screenshots is identical with the button hidden |
| Colors in one place | A search of `frontend/src` finds no hex value, `rgb()` or `dark:` outside `index.css` |
| Every screen in dark mode, by eye | Nothing is left light, dialogs and menus stand out from the panels, and all six columns can be told apart |
| The four screenshots | They're in `docs/changes/dark-mode/`, and dark mode looks as finished as light mode |
