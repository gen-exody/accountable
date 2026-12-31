# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- In dark mode, Won is white and Lost is a muted gray, such as `#7C97A0`. Midnight, which is Won's color today, almost disappears on black panels. The other four stages keep their colors, and light mode keeps all six.
- In dark mode, panels and cards are black, as the brand says. Dialogs, menus and a card being dragged use a lighter dark surface, such as `#0A2F3C`, so they stand out from the panels without an outline.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
4. An automated test, part of npm run check, proves that text in dark mode meets the contrast rules.
5. Screenshots of light mode taken before the change and after it are compared once, on this branch, and only the toggle differs.
