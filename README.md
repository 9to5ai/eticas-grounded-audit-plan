
# Audit Workbench

Audit Workbench helps an auditor turn a plain-English description of an AI system into a structured, taxonomy-grounded starting point for audit planning.

It identifies relevant Eticas AI Risk Taxonomy concepts, explains why they appear relevant, and generates draft audit criteria and evidence requests. Generated content is labelled separately from source taxonomy content. The tool does not make compliance decisions, assess control effectiveness, evaluate evidence sufficiency, or issue an assurance opinion.

## Features

- Two-stage Gemini analysis: system profiling and audit-plan generation.
- Eticas taxonomy validation and source-backed definitions and mappings.
- Editable risk cards, criteria, evidence requests, and potential taxonomy gaps.
- Markdown and JSON export.
- No accounts or database; plans are held in browser state for the session.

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

The key is read server-side and is never exposed to the browser. The app uses the stable `gemini-2.5-flash-lite` model.

## Deployment

```bash
vercel link --yes --project audit-workbench
vercel --prod --yes
```

## Useful commands

```bash
bun run build
bun run lint
```

## Project structure

```text
src/routes/index.tsx          Audit system description screen
src/routes/audit.tsx          Editable audit-plan results
src/routes/api/audit-plan.ts  Server API endpoint
src/lib/ai/                   Gemini client and prompts
src/lib/eticas/               Taxonomy loader and validation
src/data/eticas/              Vendored taxonomy data
```

## License

No license file is included. Confirm rights for the vendored Eticas data before public or commercial distribution.
