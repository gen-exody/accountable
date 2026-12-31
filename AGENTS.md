# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the whole product as it stands today. Read this first
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how code is written here. Read it before you write or change code
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: a folder for each change, with its `intent.md` and `plan.md`. Read only the current change's folder, the one named after the current branch. The others are history

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` before you finish a piece of work, and fix what fails. It runs the type check, the frontend unit tests (Vitest), the backend unit tests (pytest) and the end-to-end tests (Playwright), and fails if any of them fails. It needs Google Chrome, and nothing else running.

To run one part, use `npm run test:types`, `test:frontend`, `test:backend` or `test:e2e`.
