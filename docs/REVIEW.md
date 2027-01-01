# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

First read "Found in review" in `docs/STATUS.md`. Don't report again what the person has accepted there.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec.md and plan.md:** the change does what those documents say, with nothing missing and nothing extra. Each numbered rule it adds or changes has tests for the whole rule, not for one page or one case of it.
- **Described by spec.md:** flag any code that does something `docs/spec.md` doesn't describe.
- **Follows STANDARDS.md:** the changed code is written the way `docs/STANDARDS.md` asks.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point that doesn't block the merge. Leave out style, because `npm run check` covers it. Report at most five per review.