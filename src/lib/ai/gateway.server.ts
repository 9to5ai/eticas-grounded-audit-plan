import type { z } from "zod";

const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_TIMEOUT_MS = 25_000;

export class GeminiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
  }
}

type JsonSchema = Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// The generateContent REST API's legacy responseSchema uses Gemini's enum
// names (OBJECT, ARRAY, STRING, ...) rather than JSON Schema's lowercase type
// names. It also models nullable properties with nullable: true.
function toGeminiResponseSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(toGeminiResponseSchema);
  if (!isRecord(value)) return value;

  const converted: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === "additionalProperties") continue;

    if (key === "type" && typeof child === "string") {
      converted["type"] = child.toUpperCase();
      continue;
    }

    if (key === "type" && Array.isArray(child)) {
      const nonNullTypes = child.filter((type) => type !== "null");
      if (nonNullTypes.length === 1 && typeof nonNullTypes[0] === "string") {
        converted["type"] = nonNullTypes[0].toUpperCase();
        if (child.includes("null")) converted["nullable"] = true;
      } else {
        converted["anyOf"] = nonNullTypes.map((type) => ({
          type: typeof type === "string" ? type.toUpperCase() : type,
        }));
      }
      continue;
    }

    if (key === "properties" && isRecord(child)) {
      converted["properties"] = Object.fromEntries(
        Object.entries(child).map(([name, schema]) => [name, toGeminiResponseSchema(schema)]),
      );
      continue;
    }

    if (key === "items" || key === "anyOf") {
      converted[key] = toGeminiResponseSchema(child);
      continue;
    }

    converted[key] = child;
  }

  return converted;
}

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    finishReason?: string;
  }>;
  promptFeedback?: {
    blockReason?: string;
  };
  error?: {
    message?: string;
  };
};

export async function callModelJson<T>(opts: {
  apiKey: string;
  model: string;
  system: string;
  user: string;
  schema: JsonSchema;
  zodSchema?: z.ZodType<T>;
  timeoutMs?: number;
  requestId?: string;
}): Promise<T> {
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let res: Response;
  try {
    res = await fetch(GEMINI_API_URL + "/" + encodeURIComponent(opts.model) + ":generateContent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": opts.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.system }] },
        contents: [{ role: "user", parts: [{ text: opts.user }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: toGeminiResponseSchema(opts.schema),
        },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new GeminiError(504, "Gemini request timed out. Please retry.");
    }
    throw err;
  }

  const rawBody = await res.text();
  let json: GeminiResponse = {};
  try {
    json = JSON.parse(rawBody) as GeminiResponse;
  } catch {
    // Keep the raw response below for a useful error message.
  }

  if (!res.ok) {
    // Log the real upstream message server-side; never reflect it to the client.
    console.error("gemini upstream error", {
      requestId: opts.requestId,
      status: res.status,
      upstream: json.error?.message ?? rawBody.slice(0, 400),
    });
    if (res.status === 429) {
      throw new GeminiError(429, "Gemini rate limit reached. Please retry in a moment.");
    }
    if (res.status === 401 || res.status === 403) {
      throw new GeminiError(
        502,
        "Gemini rejected the API key. Check GEMINI_API_KEY and try again.",
      );
    }
    throw new GeminiError(res.status, "Gemini request failed. Please retry.");
  }

  const content = json.candidates
    ?.flatMap((candidate) => candidate.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();
  if (!content) {
    const reason = json.promptFeedback?.blockReason ?? json.candidates?.[0]?.finishReason;
    throw new GeminiError(
      502,
      reason
        ? "Gemini returned no usable output (" + reason + ")."
        : "Gemini returned an empty response.",
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    const normalized = content
      .replace(/^\x60\x60\x60(?:json)?\s*/i, "")
      .replace(/\s*\x60\x60\x60$/, "");
    const start = normalized.indexOf("{");
    const end = normalized.lastIndexOf("}");
    if (start >= 0 && end > start) {
      parsed = JSON.parse(normalized.slice(start, end + 1));
    } else {
      throw new GeminiError(502, "Gemini returned malformed JSON output.");
    }
  }

  if (opts.zodSchema) {
    const result = opts.zodSchema.safeParse(parsed);
    if (!result.success) {
      console.error("gemini output failed schema validation", {
        requestId: opts.requestId,
        issues: result.error.issues,
      });
      throw new GeminiError(502, "Gemini output did not match the expected schema.");
    }
    return result.data;
  }

  return parsed as T;
}
