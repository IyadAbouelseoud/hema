# Role prompts (v2: M1–M4 + M5-console)

How to use them:
1. Run `git pull` on `main`, then create your branch: `git checkout -b m<N>/<feature>`.
2. Open your coding agent (Claude Code, Cursor, Codex…) **at the repo root** so it can read `AGENTS.md`.
3. Paste your whole role prompt file as the first message, then add one line: `Today's task: <ID from docs/TASKS.md>`.
4. When the agent finishes, check that it appended to `docs/HANDOFF.md`, then open a PR for BUNYAN.

| File | Role | First task |
|---|---|---|
| `M1-frontend-journey.md` | Frontend A: trainee app (`/login`, `/today` daily loop, setup, timeline, results, complaint, relocate, help) | T-M1-1 |
| `M2-frontend-outputs.md` | Frontend B: design system (first!), landing, printable file, routing, verify (file + chain), tests, vision | **T-M2-1 by Sat 11 AM** |
| `M3-engine.md` | Engine: rules v2 audit, office score, triage, hours statement, decisions, integrity alerts, tests | T-M3-1 |
| `M4-data-crypto-ai.md` | Data, evidence, Gemini `/api/extract` + `/api/triage`, audit chain helpers, demo docs, Vercel | T-M4-1 |
| `M5-console.md` | Platform store, supervisor view, regulator/admin console, inspections, decisions, support desk, audit | **T-M5-1 by Sat 11 AM** |

These prompts are for agentic tools with real system access. Review the scope locks, forbidden actions and stop conditions before you paste one, and confirm the file paths match the repo.
