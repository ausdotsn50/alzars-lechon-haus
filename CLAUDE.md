## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for ausdotsn50/alzars-lechon-haus, through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The repo uses the five default triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Branches

Each ticket gets its own branch, `ticket/<n>-<slug>`, from main. When the work needs a fix that is not on main yet, branch from the blocker's ticket branch instead.

### Coding standards

The review reads `CODING_STANDARDS.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Deploys

A merge to `main` deploys to the live site, https://alzars-lechon-haus.vercel.app. Every other branch gets a Vercel preview. A production build fails while placeholder content is in it: see `scripts/launch-gate.mjs`. An instant rollback can pin production to an older deployment, and the pin can change at any time. Before you say whether a merge goes live, run `vercel inspect https://alzars-lechon-haus.vercel.app` to see which deployment the live site serves.
