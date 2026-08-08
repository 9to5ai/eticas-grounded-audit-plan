const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

export class GatewayError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type JsonSchema = Record<string, unknown>;

export async function callModelJson<T>(opts: {
  apiKey: string;
  model: string;
  system: string;
  user: string;
  schemaName: string;
  schema: JsonSchema;
}): Promise<T> {
  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": opts.apiKey,
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: opts.model,
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: opts.user },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: opts.schemaName, strict: true, schema: opts.schema },
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    if (res.status === 429) {
      throw new GatewayError(429, "Rate limit reached. Please retry in a moment.");
    }
    if (res.status === 402) {
      throw new GatewayError(
        402,
        "AI credits exhausted. Add credits in your workspace billing settings.",
      );
    }
    throw new GatewayError(res.status, `AI request failed (${res.status}): ${body.slice(0, 400)}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new GatewayError(502, "The AI service returned an empty response.");

  try {
    return JSON.parse(content) as T;
  } catch {
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(content.slice(start, end + 1)) as T;
    }
    throw new GatewayError(502, "The AI service returned malformed output.");
  }
}
