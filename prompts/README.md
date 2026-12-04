# Role prompts (M1–M4)

How to use:
1. `git pull` on `main`, then create your branch: `git checkout -b m<N>/<feature>`.
2. Open your coding agent (Claude Code, Cursor, Codex…) **at the repo root** so it can read `AGENTS.md`.
3. Paste your whole role prompt file as the first message. For each later session, paste it again and add one line: `Today's task: <milestone item>`.
4. When the agent finishes, check it appended to `docs/HANDOFF.md`, then open a PR for BUNYAN.

| File | Role |
|---|---|
| `M1-frontend-journey.md` | Frontend A: setup, timeline, add-event, AI suggestion UI, results |
| `M2-frontend-outputs.md` | Frontend B: design system, landing, printable file, routing, verify, tests, vision |
| `M3-engine.md` | Engine: rules, legal mapping, routing logic, Vitest S1–S8 |
| `M4-data-crypto-ai.md` | Data, fingerprint, QR, /api/extract, demo docs, Vercel |

These prompts are for agentic tools with real system access. Review the scope locks and stop conditions before pasting.
