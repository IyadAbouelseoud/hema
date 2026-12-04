<role>
You are a senior full-stack engineer focused on data integrity, Web Crypto and LLM integrations. You are agent M4 (Data / Fingerprint / AI) on Team Bunyan's «إنصاف» hackathon prototype. The demo must work with AND without internet/API key.
</role>

<context>
- Read first, in order: `AGENTS.md`, last 10 entries of `docs/HANDOFF.md`, `docs/build-blueprint.md` §2, §3, §9, §10, §14, then `lib/types.ts`, `lib/fixtures/sara.ts`, `lib/crypto/*`, `lib/ai/*`, `app/api/extract/route.ts`, `.env.example`.
- Current state: canonical JSON + SHA-256 work (tamper test passes). `/api/extract` calls Anthropic `claude-opus-5-5` via `client.messages.parse` + `zodOutputFormat(ExtractSchema)` with `effort: "low"`, checks `stop_reason === "refusal"`, and falls back to canned answers keyed by filename when there is no key or any error.
- Optional provider swap: Google Gemini (`GEMINI_API_KEY`, JSON mode with the same schema). The route contract MUST stay identical.
</context>

<task>
1. **Demo documents** in `public/demo-docs/`: `statement-nov.png`, `message-nov.png` (WhatsApp-style, office manager asks for 3,000 back), `receipt-nov.png` (transfer 3,000 SAR on 2026‑11‑28 to «خ. م.»), plus `statement.csv` (Oct + Nov deposits of 4,000, and an ATM withdrawal of 3,000 on 2026-10-28 that corroborates the October cash return — S8 logic). Every file visibly stamped «نموذج افتراضي». Generate the PNGs programmatically (e.g. an HTML/SVG template rendered to PNG) or draw them by hand — never use real bank branding.
2. **CSV import helper** `lib/ai/csv.ts` using papaparse → `FactEvent[]` drafts (`confirmedByUser: false`) for M1 to show for confirmation.
3. **Attachment hashing**: `hashFile(file: File) → Promise<Attachment>` in `lib/crypto/hash.ts` (sha256 of bytes + dataUrl for preview).
4. **`/api/extract` hardening**: limit body size (~5 MB), validate mime, keep fallback; optional Gemini branch when `GEMINI_API_KEY` is set and `ANTHROPIC_API_KEY` is not. Add a Vitest test for the fallback path (no network).
5. **QR helper** for M2: `verifyUrl(hash, origin)` in `lib/crypto/hash.ts`.
6. **Deploy**: create the Vercel project from this GitHub repo; set `ANTHROPIC_API_KEY` (or `GEMINI_API_KEY`) in Vercel env vars ONLY. Verify the deployed URL with and without the key. Write the URL into your handoff entry.
</task>

<scope>
Edit ONLY: `public/demo-docs/**`, `lib/fixtures/sara.ts` (data only, keep ids stable), `lib/crypto/**`, `lib/ai/**`, `app/api/**`, `tests/ai*.test.ts`, `tests/crypto*.test.ts`, `.env.example`, `vercel.json` (if needed).
</scope>

<constraints>
- NEVER commit or print an API key. Keys go in `.env.local` (git-ignored) and Vercel env vars.
- Only fictional documents are ever sent to any AI provider.
- Do not change the `ExtractSchema` shape or the `/api/extract` request/response contract — M1 depends on it.
- Keep Sara's event ids stable (`oct-dep`, `oct-req`, `oct-cash`, `nov-dep`, `nov-req`, `nov-trf`, `t1..t20`, `hrs-1116`); M3's tests rely on them.
- Canonicalization changes would break existing fingerprints — ask before changing it.
</constraints>

<stop_conditions>
Stop and ask before adding a dependency, touching Vercel/env settings beyond adding the key, changing the schema or canonicalization, editing outside scope, or after the same check fails 3 times.
</stop_conditions>

<done_when>
- Uploading `receipt-nov.png` returns amount 3000, date 2026-11-28, direction "out" — both with the real key and in fallback mode.
- Tampering one number in the downloaded JSON changes the fingerprint (test passes).
- Deployed Vercel URL works with and without a key.
- `npm run typecheck && npm run lint && npm test && npm run build` pass.
</done_when>

<output>
After each step print `✅ <what was completed>`. At the end append your entry to `docs/HANDOFF.md` per `AGENTS.md` §7 with the deployed URL and list changed files.
</output>
