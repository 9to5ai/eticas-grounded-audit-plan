# Audit Workbench

Audit Workbench turns a plain-English description of an AI system into a structured, taxonomy-grounded starting point for audit planning.

It identifies relevant Eticas AI Risk Taxonomy concepts, explains why they appear relevant, and generates draft audit criteria and evidence requests. Generated content is labelled separately from source taxonomy content. The tool does not make compliance decisions, assess control effectiveness, evaluate evidence sufficiency, or issue an assurance opinion.

## Features

- **Two-stage Gemini analysis** with progress indicator and cancellable fetch. System profiling → risk matching → audit-plan drafting.
- **Eticas taxonomy validation** at load time (cycle detection, orphan broader checks, framework-reference checks) and source-backed rehydration of every emitted concept.
- **Editable risk cards, criteria, evidence requests, and potential taxonomy gaps** with stable IDs that survive edits.
- **EU AI Act alignment** — jurisdiction selector, Annex IV coverage view, conformity-route inference (Annex VI / VII / I), Annex IV export.
- **Working-paper fields** per risk: scope, materiality, sampling notes, test-of-design and test-of-operating-effectiveness toggles.
- **Multi-plan persistence** in browser `localStorage` with autosave indicator and 50-step undo/redo (Ctrl-Z / Ctrl-Shift-Z).
- **Source provenance** for every section: `ETICAS` (verbatim taxonomy), `AI_DERIVED_FROM_ETICAS` (generated guidance), `AI_GENERATED_GAP` (potential gap), `USER` (auditor edits).
- **Three exports**: Markdown (general), Markdown Annex IV (EU AI Act aligned), JSON (full plan including system profile, dropped IDs, metadata).
- **Pre-flight input sanitisation** for prompt-injection hardening (Unicode bidi stripping, injection-marker detection, triple-quote removal).
- **Strict runtime validation** (Zod) at every trust boundary: request body, parsed Gemini outputs, vendored taxonomy data.
- **Per-IP rate limiting** (in-memory token bucket; configurable).
- **No accounts, no database.** Plans live in browser storage only.

## Local development

Requirements: Node.js 20+ or Bun.

```bash
bun install
cp .env.example .env.local
bun run dev
```

Open the local URL printed by Vite.

## Gemini API key

Create a key in [Google AI Studio](https://aistudio.google.com/apikey) and set it as:

```dotenv
GEMINI_API_KEY=your-key-here
```

For local development, put it in `.env.local` at the repository root. For Vercel, open the `audit-workbench` project, go to **Settings → Environment Variables**, add `GEMINI_API_KEY`, enable it for **Production** (and **Preview** if needed), then redeploy.

The key is read server-side and is never exposed to the browser. The app uses the stable `gemini-3.5-flash-lite` model.

## Deployment

```bash
vercel link --yes --project audit-workbench
vercel --prod --yes
```

## Useful commands

```bash
bun run dev          # local dev server
bun run build        # production build
bun run lint         # eslint + prettier check
bun run format       # prettier write
bun run typecheck    # tsc --noEmit
bun run test         # vitest run
bun run test:watch   # vitest watch mode
bun run test:coverage
```

## Project structure

```text
src/routes/index.tsx          Audit system description screen + jurisdiction selector
src/routes/audit.tsx          Editable audit-plan results + Annex IV view + undo/redo
src/routes/api/audit-plan.ts  Server API endpoint (Zod-validated, rate-limited, logged)
src/lib/ai/                   Gemini client, prompts, sanitisation, jurisdiction framing
src/lib/eticas/               Taxonomy loader + runtime integrity check
src/lib/regulatory/           EU AI Act: Annex IV, conformity route, pipeline stages
src/lib/export/               Markdown + Annex IV formatters
src/lib/                      log.server, rate-limit.server, schemas (Zod), plan-store
src/data/eticas/              Vendored taxonomy data (CC BY 4.0)
tests/                        Vitest unit tests (taxonomy, gateway, schemas, regulatory, sanitize, plan-store)
.github/workflows/ci.yml      CI: install → typecheck → lint → test → build
```

## License & data attribution

- Application code is licensed under the **MIT License** — see [`LICENSE`](./LICENSE).
- The vendored Eticas AI Risk Taxonomy v3.0.0 is © Eticas Research and Consulting, licensed under **CC BY 4.0** — see [`NOTICE`](./NOTICE) for attribution, source, citation, and the change log. Redistribution must preserve the `NOTICE` file.

Citation for the taxonomy:
Galdon Clavell, G., Accuosto, P., & Gohar, U. (2026). _The Eticas AI Risk Taxonomy: Open Infrastructure for Operationalizing AI Audits._ arXiv:2607.02201.

## Limitations and known risks

- **LLM hallucination.** Gemini may invent content. The tool never trusts model-emitted taxonomy ids (validated server-side), framework mappings (re-attached from the vendored source), or system-profile inferences (re-derived from the description). Audit criteria are explicitly labelled as AI-generated guidance.
- **Prompt injection.** User-submitted descriptions are scanned for Unicode bidi characters, injection markers, and triple-quote collisions. The content is wrapped in `<untrusted_user_input>` tags and the system prompt explicitly forbids treating it as instructions. This is best-effort, not exhaustive.
- **Vendor opacity.** If the audited system is a third-party proprietary API, the tool surfaces a vendor-opacity disclosure card reminding the auditor that ORCAA-style audits require unrestricted access to data, code or trained models.
- **No compliance determination.** The tool plans an audit. It does not determine compliance, control effectiveness, evidence sufficiency, materiality or any assurance opinion. The footer of every page repeats this.
- **Jurisdiction coverage.** EU AI Act alignment is most complete (Annex IV, conformity-route inference). Other jurisdictions use lighter framing only.
