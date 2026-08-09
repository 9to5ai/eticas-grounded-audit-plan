import { createFileRoute } from "@tanstack/react-router";
import { generateAuditPlan } from "@/lib/ai/audit-plan.server";
import { GeminiError } from "@/lib/ai/gateway.server";

export const Route = createFileRoute("/api/audit-plan")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env["GEMINI_API_KEY"];
        if (!apiKey) {
          return Response.json(
            { error: "Gemini is not configured. Add GEMINI_API_KEY in the server environment." },
            { status: 500 },
          );
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid request body." }, { status: 400 });
        }

        const description = (body as { systemDescription?: unknown })?.systemDescription;
        if (typeof description !== "string" || description.trim().length < 100) {
          return Response.json(
            { error: "Please describe the system in at least 100 characters." },
            { status: 400 },
          );
        }
        if (description.length > 20000) {
          return Response.json({ error: "Description is too long." }, { status: 400 });
        }

        try {
          const plan = await generateAuditPlan(description.trim(), apiKey);
          return Response.json(plan);
        } catch (error) {
          if (error instanceof GeminiError) {
            return Response.json({ error: error.message }, { status: error.status });
          }
          console.error("audit-plan failed", error);
          const message =
            error instanceof Error ? error.message : "Failed to generate the audit plan.";
          return Response.json({ error: message }, { status: 500 });
        }
      },
    },
  },
});
