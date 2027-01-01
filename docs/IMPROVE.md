# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change:
   - **The review's findings.** Record them in `docs/STATUS.md`, under "Found in review", with what the person decided about each one: fixed, accepted or still open.
   - **What the person corrected, and what the checks caught.** Git shows neither, so look in the coding agent's sessions for this branch. Claude Code keeps them in `~/.claude/projects/`.
2. For a mistake that has happened twice, counting the list below, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks or the hooks instead. A rule that's written down and still gets broken needs a tool, not another rule. Add a mistake that's new to the list below.
3. Remove anything out of date, and take a mistake off the list once it has a rule or a tool.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

| Change | Mistake |
|---|---|
| `dark-mode` | This product's details, such as the colors of its stages, were added to the `brand` skill. They belong in `docs/spec.md` |
| `dark-mode` | The script that compares light mode before and after was thrown away each time, so Build, Test and the review each wrote their own. Keep it if another change needs one |
