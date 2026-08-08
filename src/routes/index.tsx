import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Loader2, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { setPlan } from "@/lib/plan-store";
import { concepts, taxonomyConfig } from "@/lib/eticas/taxonomy";
import type { AuditPlan } from "@/types/audit";

const DEMO = `We are auditing a customer-support solution built using Microsoft Copilot Studio. Customers interact with an AI agent that answers questions using an internal knowledge base and customer information stored in CRM. The agent can create support tickets and issue refunds up to $100. Refunds above $100 require human approval. Conversations and actions are logged.`;

const PLACEHOLDER = `We are auditing an AI-powered customer-support system. The system answers customer questions using an internal knowledge base, retrieves customer information from CRM, creates support tickets and can execute certain customer-service actions. Higher-risk actions require human approval. Customer conversations are logged for monitoring and quality assurance.`;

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tooShort = description.trim().length < 100;

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/audit-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ systemDescription: description.trim() }),
      });
      const json = (await res.json()) as AuditPlan | { error: string };
      if (!res.ok || "error" in json) {
        setError("error" in json ? json.error : "Failed to generate the audit plan.");
        return;
      }
      setPlan(json);
      void navigate({ to: "/audit" });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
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
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={PLACEHOLDER}
          className="min-h-64 resize-y bg-card text-[15px] leading-relaxed"
          aria-label="System description"
        />
        <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-muted-foreground">
          <span>{description.trim().length} / 100 characters minimum</span>
          <button
            type="button"
            className="underline underline-offset-4 hover:text-foreground"
            onClick={() => setDescription(DEMO)}
          >
            Load example description
          </button>
        </div>
      </div>

      {error ? (
        <p className="mt-4 rounded-sm border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex items-center gap-4">
        <Button size="lg" disabled={tooShort || loading} onClick={generate}>
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Generating audit plan…
            </>
          ) : (
            <>
              Generate audit plan <ArrowRight className="size-4" />
            </>
          )}
        </Button>
        {loading ? (
          <span className="text-sm text-muted-foreground">
            Matching the description against the taxonomy, then drafting criteria and evidence.
          </span>
        ) : null}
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
