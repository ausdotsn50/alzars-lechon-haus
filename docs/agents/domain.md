# Domain Docs

When the engineering skills explore the codebase, this file tells them how to read this repo's domain documentation.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root, or
- **`GLOSSARY-MAP.md`**: if the repo root has this file, it points at one `GLOSSARY.md` per context. Read each one that is relevant to the topic.
- **`docs/adr/`**: read the ADRs that touch the area of your next task. In multi-context repos, also check `src/<context>/docs/adr/` for context-scoped decisions.

If any of these files do not exist, **proceed silently**. Do not flag their absence, and do not suggest creating them upfront. When a term or a decision gets resolved, the `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily.

## File structure

Single-context repo (most repos):

```
/
├── GLOSSARY.md
├── docs/adr/
│   ├── 0001-event-sourced-orders.md
│   └── 0002-postgres-for-write-model.md
└── src/
```

Multi-context repo (presence of `GLOSSARY-MAP.md` at the root):

```
/
├── GLOSSARY-MAP.md
├── docs/adr/                          ← system-wide decisions
└── src/
    ├── ordering/
    │   ├── GLOSSARY.md
    │   └── docs/adr/                  ← context-specific decisions
    └── billing/
        ├── GLOSSARY.md
        └── docs/adr/
```

## Use the glossary's vocabulary

When your output names a domain concept, use the term that `GLOSSARY.md` defines. Examples of such output are an issue title, a refactor proposal, a hypothesis or a test name. Do not drift to synonyms that the glossary tells you to avoid.

If the concept that you need is not in the glossary yet, treat that as a signal. Either you are inventing language that the project does not use (reconsider), or the glossary has a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (event-sourced orders), but worth reopening because…_
