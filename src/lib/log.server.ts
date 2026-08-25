/**
 * Thin structured-logging wrapper. The intent is to give every error path a
 * consistent shape (requestId, route, descriptionLength, latencyMs, etc.)
 * while keeping the API small enough that call sites stay cheap.
 *
 * The default backend is JSON-on-stdout. On Vercel the platform captures
 * stdout and routes it to its log drain. Avoid console.log/console.error
 * directly elsewhere in the codebase — use this module instead.
 */

type LogLevel = "debug" | "info" | "warn" | "error";

type LogContext = Record<string, unknown>;

const REDACT_KEYS = new Set(["systemDescription", "description", "apiKey", "content"]);

function redact(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(redact);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = REDACT_KEYS.has(k) ? "[REDACTED]" : redact(v);
  }
  return out;
}

function emit(level: LogLevel, context: LogContext, msg: string): void {
  const redacted = redact(context) as LogContext;
  const payload: LogContext = {
    t: new Date().toISOString(),
    level,
    msg,
    ...redacted,
  };
  const line = JSON.stringify(payload);
  if (level === "error" || level === "warn") {
    console.error(line);
  } else {
    console.log(line);
  }
}

export const log = {
  debug: (context: LogContext, msg: string) => emit("debug", context, msg),
  info: (context: LogContext, msg: string) => emit("info", context, msg),
  warn: (context: LogContext, msg: string) => emit("warn", context, msg),
  error: (context: LogContext, msg: string) => emit("error", context, msg),
};

/**
 * Stable per-request id, used to correlate logs across the request lifecycle.
 * Prefer the platform-provided header (x-vercel-id) when present.
 */
export function getRequestId(request: Request): string {
  const headers = request.headers;
  return (
    headers.get("x-vercel-id") ??
    headers.get("x-request-id") ??
    globalThis.crypto?.randomUUID?.() ??
    Math.random().toString(36).slice(2)
  );
}
