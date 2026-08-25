import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NonsenseHint } from "@/components/NonsenseHint";
import { evaluateDescriptionQuality } from "@/lib/ai/quality";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { setPlan } from "@/lib/plan-store";
import { concepts, taxonomyConfig } from "@/lib/eticas/taxonomy";
import { JURISDICTIONS } from "@/lib/ai/jurisdiction";
import type { AuditPlan } from "@/types/audit";

const DEMO = `We are auditing a customer-support solution built using Microsoft Copilot Studio. Customers interact with an AI agent that answers questions using an internal knowledge base and customer information stored in CRM. The agent can create support tickets and issue refunds up to $100. Refunds above $100 require human approval. Conversations and actions are logged.`;

const PLACEHOLDER = `We are auditing an AI-powered customer-support system. The system answers customer questions using an internal knowledge base, retrieves customer information from CRM, creates support tickets and can execute certain customer-service actions. Higher-risk actions require human approval. Customer conversations are logged for monitoring and quality assurance.`;

type Stage = "idle" | "stage-a" | "stage-b" | "done";

const STAGE_COPY: Record<Exclude<Stage, "idle" | "done">, { label: string; detail: string }> = {
  "stage-a": {
    label: "Stage 1 of 2",
    detail: "Matching the description against the Eticas taxonomy…",
  },
  "stage-b": {
    label: "Stage 2 of 2",
    detail: "Drafting audit criteria and evidence requests…",
  },
};

// Stage 1 typically dominates wall-clock time; we flip to Stage 2 once the
// elapsed time crosses this heuristic boundary. This isn't perfectly accurate
// (a single Stage B call could run longer than both Stage A and B combined),
// but it gives the user something to look at instead of a silent spinner.
const STAGE_FLIP_MS = 6_000;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Audit Workbench — Taxonomy-grounded audit planning" },
      {
        name: "description",
        content:
          "Describe an AI system in plain English and receive a taxonomy-grounded audit plan: applicable Eticas risks, audit criteria and concrete evidence requests.",
      },
      { property: "og:title", content: "AI Audit Workbench" },
      {
        property: "og:description",
        content:
          "Turn a plain-English AI system description into applicable risks, audit criteria and evidence requests grounded in the Eticas AI Risk Taxonomy.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const [description, setDescription] = useState("");
  const [jurisdiction, setJurisdiction] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [nonsenseChecked, setNonsenseChecked] = useState(false);
  const startedAtRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Drives the elapsed-time counter. requestAnimationFrame would be smoother
  // but a 250ms tick is enough granularity for a human reader.
  useEffect(() => {
    if (!loading) return;
    const tick = window.setInterval(() => {
      if (startedAtRef.current != null) {
        setElapsedMs(Date.now() - startedAtRef.current);
      }
    }, 250);
    return () => window.clearInterval(tick);
  }, [loading]);

  // Promote the displayed stage after the heuristic boundary.
  useEffect(() => {
    if (stage !== "stage-a") return;
    if (elapsedMs < STAGE_FLIP_MS) return;
    setStage("stage-b");
  }, [stage, elapsedMs]);

  const isEmpty = description.trim().length === 0;

  async function generate() {
    // Block low-signal inputs before they hit the API. The heuristic is
    // intentionally loose (>= 2 signals must fire) so a senior auditor
    // describing a niche system without AI-specific vocabulary is not
    // affected — they can still write a long off-topic description and
    // proceed, since long text only fires a single signal.
    const verdict = evaluateDescriptionQuality(description);
    if (verdict.looksLikeNonsense) {
      setNonsenseChecked(true);
      setError(
        "This description looks too vague or off-topic to produce a useful audit plan. Expand it with what the system does, who uses it, what data it touches, and how humans are involved.",
      );
      return;
    }

    setLoading(true);
    setError(null);
    setNonsenseChecked(true);
    setStage("stage-a");
    setElapsedMs(0);
    startedAtRef.current = Date.now();
    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/audit-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemDescription: description.trim(),
          ...(jurisdiction ? { jurisdiction } : {}),
        }),
        signal: abortRef.current.signal,
      });
      const json = (await res.json()) as AuditPlan | { error: string };
      if (!res.ok || "error" in json) {
        setError("error" in json ? json.error : "Failed to generate the audit plan.");
        setStage("idle");
        return;
      }
      setStage("done");
      setPlan(json);
      void navigate({ to: "/audit" });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("Generation cancelled.");
      } else {
        setError("Network error. Please try again.");
      }
      setStage("idle");
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }

  function cancel() {
    abortRef.current?.abort();
  }

  // The user is editing again — re-hide the hint until the next submit attempt.
  function onDescriptionChange(next: string) {
    setDescription(next);
    if (nonsenseChecked) setNonsenseChecked(false);
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-6 py-16">
      <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
        <ScrollText className="size-3.5" />
        AI Audit Workbench
      </div>

      <h1 className="mt-10 font-serif text-4xl leading-tight font-semibold sm:text-5xl">
        What are you auditing?
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
        Describe the AI system, product or process. Include what it does, who uses it, what
        information it accesses, important integrations, decisions or actions it can take, and how
        humans are involved.
      </p>

      <div className="mt-8">
        <Textarea
          id="system-description"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder={PLACEHOLDER}
          className="min-h-64 resize-y bg-card text-[15px] leading-relaxed"
          aria-label="System description"
          aria-describedby="system-description-counter"
        />
        <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-muted-foreground">
          <span id="system-description-counter" role="status" aria-live="polite">
            {description.trim().length} characters
          </span>
          <button
            type="button"
            className="underline underline-offset-4 hover:text-foreground"
            onClick={() => setDescription(DEMO)}
            aria-label="Replace the description with the example text"
          >
            Load example description
          </button>
        </div>
        <NonsenseHint description={description} visible={nonsenseChecked} />
      </div>

      <div className="mt-6 grid max-w-md gap-1.5">
        <label
          htmlFor="jurisdiction"
          className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase"
        >
          Primary jurisdiction
        </label>
        <Select value={jurisdiction} onValueChange={setJurisdiction}>
          <SelectTrigger id="jurisdiction">
            <SelectValue placeholder="Select jurisdiction (optional)" />
          </SelectTrigger>
          <SelectContent>
            {JURISDICTIONS.map((j) => (
              <SelectItem key={j.value} value={j.value}>
                {j.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-sm border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        {!loading ? (
          <Button size="lg" disabled={isEmpty} onClick={generate}>
            Generate audit plan <ArrowRight className="size-4" />
          </Button>
        ) : (
          <>
            <Button size="lg" variant="secondary" onClick={cancel}>
              Cancel
            </Button>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              <span>
                {stage === "stage-a" || stage === "stage-b"
                  ? `${STAGE_COPY[stage].label} — ${STAGE_COPY[stage].detail}`
                  : "Working…"}
              </span>
              <span className="font-mono text-[11px] tabular-nums">{formatElapsed(elapsedMs)}</span>
            </div>
          </>
        )}
      </div>

      <footer className="mt-16 border-t border-border pt-6 text-xs leading-relaxed text-muted-foreground">
        Risks are grounded in the {taxonomyConfig.title ?? "Eticas AI Risk Taxonomy"}
        {taxonomyConfig.version ? ` v${taxonomyConfig.version}` : ""} ({concepts.length} concepts).
        Audit criteria and evidence requests are AI-generated guidance, clearly labelled as such.
        This tool plans an audit; it does not determine compliance, control effectiveness, evidence
        sufficiency or any assurance conclusion.
      </footer>
    </main>
  );
}

function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remSeconds = seconds % 60;
  return `${minutes}m ${remSeconds.toString().padStart(2, "0")}s`;
}
