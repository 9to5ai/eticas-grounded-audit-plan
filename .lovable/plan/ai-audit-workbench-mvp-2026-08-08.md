# AI Audit Workbench — MVP

An auditor describes an AI system in plain English and gets back a taxonomy-grounded audit plan: applicable Eticas risks (verbatim definitions), why each applies, generated audit criteria, concrete evidence requests, framework mappings, and optional taxonomy gaps — with every item labelled by source.

## Taxonomy source (verified)

`Eticas-AI/ai-risk-taxonomy-public` exposes `taxonomy.yaml` (68 KB, concepts with id/type/label/definition/scope/lifecycle_stages/maturity/perspective/mappings), `mappings.yaml` (framework registry) and `config.yaml`. These files will be vendored into `src/data/eticas/` and parsed at build/startup into a typed concept index. Individual risks are never hardcoded in logic.

## Flow

1. **Landing (`/`)** — "What are you auditing?", large textarea (100-char minimum), "Generate audit plan" button, one-click demo description (Copilot Studio scenario, demo data only).
2. **Generate** — POST to the audit-plan endpoint; two LLM stages.
3. **Results (`/audit`)** — overview summary, risk cards, gaps section, export.

## Two-stage LLM pipeline

- **Stage A — Understand & match**: system description + compact taxonomy catalogue (id, label, definition, category, scope) → system profile (purpose, users, affected parties, capabilities, data types/sources, outputs, automated decisions/actions, external tools, human oversight, deployment context, uncertainties; unknowns as null/empty) + 5–15 selected taxonomy IDs with relevance text and confidence, ranked critical/high/moderate.
- **Server-side validation**: every returned `taxonomy_id` must exist in the loaded index; unknown IDs are dropped, not repaired by prompting. Names, definitions and framework mappings are re-hydrated from the YAML — never from model output.
- **Stage B — Build plan**: validated concepts + profile → overview summary, audit criteria per risk (testable, outcome-oriented, technology-neutral), concrete evidence requests per criterion, and a high-threshold second pass for taxonomy gaps.
- Model: Google Gemini API (`gemini-2.5-flash-lite`), structured output, server-side key only. Gemini rate-limit and key errors are surfaced in the UI.

## Provenance

Every object carries `source: "ETICAS" | "AI_DERIVED_FROM_ETICAS" | "AI_GENERATED_GAP" | "USER"`, stored on the data, not implied by layout. UI shows distinct badges: `ETICAS`, `AI GENERATED — DERIVED FROM ETICAS`, `POTENTIAL TAXONOMY GAP — AI GENERATED`. Missing mappings render "No Eticas framework mapping available." No compliance, effectiveness or sufficiency language anywhere.

## Results UI

- **Overview** — AI-generated summary of the system and the plan's focus.
- **Risk cards** (expandable, one per risk): risk name + ETICAS badge, verbatim Eticas definition, "Why this appears relevant", criteria (AI-derived badge), evidence request list, framework mappings from taxonomy data. Controls: accept / edit / remove risk; edit criterion; add / edit / delete evidence items.
- **Potential taxonomy gaps** (only when present): name, description, relevance, closest Eticas concepts, insufficiency explanation, suggested criterion and evidence; accept-as-additional-risk or dismiss.
- **Export audit plan** — Markdown (required) and JSON, preserving description, overview, risks, definitions, relevance, criteria, evidence, mappings, gaps.

Visual direction: an auditor's instrument, not a chatbot — restrained neutral surface, one accent, strong typographic hierarchy, dense tabular/card layout, semantic design tokens.

## State

Client-side only; no database, no accounts. The generated plan and all user edits live in app state for the session.

## Technical notes

- TanStack Start. `src/routes/index.tsx` becomes the describe screen; `src/routes/audit.tsx` renders results. Server route `src/routes/api/audit-plan.ts` (POST) implements the pipeline.
- `src/lib/eticas/` — loader, typed `TaxonomyConcept` / `FrameworkMapping`, id index and parent/child (`broader`) relationships, validation helper.
- `src/lib/ai/` — stage-A and stage-B prompts + zod schemas; `src/lib/export/markdown.ts`; `src/types/audit.ts` holds the `AuditPlan` schema from the PRD.
- The full taxonomy is passed as structured, trimmed records (mappings excluded from Stage A input to keep the prompt lean; re-attached from source after validation).
- Head metadata set per route.

## Verification

Run the seven PRD scenarios (gen-AI support, credit model, recruitment, medical decision support, computer vision, coding assistant, low-risk document classification) through the endpoint and confirm plans differ materially, all taxonomy IDs are valid, and definitions match source text.

## Out of scope

Evidence upload, findings, scoring, opinions, monitoring, GRC integrations, collaboration, accounts, Copilot Studio-specific logic.
