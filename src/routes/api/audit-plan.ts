import { createFileRoute } from "@tanstack/react-router";
import { generateAuditPlan } from "@/lib/ai/audit-plan.server";
import { GeminiError } from "@/lib/ai/gateway.server";
import { getRequestId, log } from "@/lib/log.server";
import { clientKey, rateLimit } from "@/lib/rate-limit.server";
import { requestBodySchema } from "@/lib/schemas";

export const Route = createFileRoute("/api/audit-plan")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const requestId = getRequestId(request);
        const ip = clientKey(request);
        const started = Date.now();

        // 1. Rate-limit per IP. Fail fast before reading the body.
        const rl = rateLimit(`audit-plan:${ip}`);
        if (!rl.ok) {
          log.warn({ requestId, ip, retryAfterSeconds: rl.retryAfterSeconds }, "rate limited");
          return Response.json(
            { error: "Too many requests. Please retry later.", requestId },
            {
              status: 429,
              headers: {
                "Retry-After": String(rl.retryAfterSeconds),
              },
            },
          );
        }

        // 2. Authorisation.
        const apiKey = process.env["GEMINI_API_KEY"];
        if (!apiKey) {
          log.error({ requestId }, "GEMINI_API_KEY not configured");
          return Response.json(
            {
              error: "The audit service is not configured. Please contact the administrator.",
              requestId,
            },
            { status: 503 },
          );
        }

        // 3. Body validation.
        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ error: "Invalid request body.", requestId }, { status: 400 });
        }

        const parsed = requestBodySchema.safeParse(raw);
        if (!parsed.success) {
          log.warn({ requestId, issues: parsed.error.issues }, "request body failed validation");
          return Response.json(
            {
              error: "Please describe the system before generating a plan.",
              requestId,
            },
            { status: 400 },
          );
        }

        // 4. Generate plan.
        try {
          const plan = await generateAuditPlan(parsed.data.systemDescription, apiKey, {
            ...(parsed.data.jurisdiction ? { jurisdiction: parsed.data.jurisdiction } : {}),
            requestId,
          });
          log.info(
            {
              requestId,
              ip,
              descriptionLength: parsed.data.systemDescription.length,
              riskCount: plan.risks.length,
              gapCount: plan.taxonomyGaps.length,
              droppedCount: plan.metadata.droppedTaxonomyIds?.length ?? 0,
              jurisdiction: parsed.data.jurisdiction,
              latencyMs: Date.now() - started,
            },
            "audit plan generated",
          );
          return Response.json(plan);
        } catch (error) {
          if (error instanceof GeminiError) {
            log.warn({ requestId, status: error.status, message: error.message }, "gemini error");
            // Retry-After on rate-limit responses.
            const headers: Record<string, string> = {};
            if (error.status === 429) headers["Retry-After"] = "5";
            return Response.json(
              {
                error: sanitizeUserMessage(error.status, error.message),
                requestId,
              },
              { status: error.status, headers },
            );
          }
          log.error(
            { requestId, err: error, latencyMs: Date.now() - started },
            "audit-plan failed",
          );
          return Response.json(
            {
              error: "Audit generation failed. Please try again.",
              requestId,
            },
            { status: 500 },
          );
        }
      },
    },
  },
});

/**
 * Maps a Gemini error to a fixed user-facing string. Never reflect the raw
 * upstream message — only generic guidance plus the request id.
 */
function sanitizeUserMessage(status: number, _original: string): string {
  if (status === 429) return "Gemini rate limit reached. Please retry in a moment.";
  if (status === 502) return "The audit service is temporarily unavailable. Please retry.";
  if (status === 504) return "The audit service timed out. Please retry.";
  return "Audit generation failed. Please try again.";
}
