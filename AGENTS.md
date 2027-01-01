# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the whole product as it stands today. Read this first
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how code is written here. Read it before you write or change code
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: a folder for each change, with its `intent.md` and `plan.md`. Read only the current change's folder, the one named after the current branch. The others are history

Update `docs/STATUS.md` when you finish a piece of work

When a plan accepts something that differs from `docs/spec.md`, such as a known fault, say so in the spec too. After the merge, the plan is history and nobody reads it

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`

## Checks

Run `npm run check` before you finish a piece of work, and fix what fails. It fails if any of these does:

- Formatting: Prettier and ruff. `npm run format` fixes it
- Lint: ESLint and ruff, with a maximum complexity of 15 for each function
- Types: tsc for the frontend and ty for the backend
- Secrets: gitleaks, in git's history and in the folder. Only the git-ignored `.env` may hold secrets
- Tests, as in `npm test`: the tests of Claude Code's hooks, then Vitest and pytest, both with at least 80% coverage, then Playwright

It needs gitleaks and Google Chrome, and nothing else running. While you work, `npm run check:quick` runs everything except the end-to-end tests.

To run one part, use `npm run format:check`, `lint`, `secrets`, `test:types`, `test:hooks`, `test:frontend`, `test:backend` or `test:e2e`.

Fix the code, not the check. Don't turn off a rule, ignore a line or lower a limit without asking the user first.

## Hooks

- On each commit, lefthook formats the staged files, then runs lint, types and gitleaks. It's set up in `lefthook.yml`
- When Claude Code finishes a turn, `npm run check:quick` runs, and a failure comes back once to be fixed
- Claude Code can't edit the file that holds the secrets, or run a shell command that names it, even in a commit message. Ask the user to make the change
- Claude Code mustn't run Python or pip directly, and a hook blocks the usual ways. Use `uv run python` and `uv add`

Claude Code's hooks are in `.claude/hooks/` and are turned on in `.claude/settings.json`, except the reviewer's, which is turned on in its own file.

## Subagents

Claude Code's subagents are in `.claude/agents/`. Both run on Sonnet, report what they find and change nothing:

- `reviewer` reviews a branch or a commit against `docs/REVIEW.md`. A hook lets it run only commands that read
- `ui-check` checks the running app in the browser against the `brand` skill and `docs/spec.md`. Start the app first. Its screenshots go in `.playwright-mcp/`, which git ignores
