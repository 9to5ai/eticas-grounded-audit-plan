import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callModelJson, GeminiError } from "@/lib/ai/gateway.server";

const validSchema = {
  type: "object",
  additionalProperties: false,
  required: ["ok"],
  properties: { ok: { type: "boolean" } },
};

type FetchMock = ReturnType<typeof vi.fn>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("callModelJson", () => {
  let originalFetch: typeof fetch;
  let fetchMock: FetchMock;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("returns parsed JSON on a clean response", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }),
    );
    const out = await callModelJson({
      apiKey: "k",
      model: "gemini-3.5-flash-lite",
      system: "s",
      user: "u",
      schema: validSchema,
    });
    expect(out).toEqual({ ok: true });
  });

  it("strips leading ```json fences and recovers", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        candidates: [{ content: { parts: [{ text: '```json\n{"ok":true}\n```' }] } }],
      }),
    );
    const out = await callModelJson({
      apiKey: "k",
      model: "m",
      system: "s",
      user: "u",
      schema: validSchema,
    });
    expect(out).toEqual({ ok: true });
  });

  it("recovers by extracting the first { ... last } substring", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        candidates: [
          {
            content: {
              parts: [{ text: 'Here you go: {"ok":true} thanks!' }],
            },
          },
        ],
      }),
    );
    const out = await callModelJson({
      apiKey: "k",
      model: "m",
      system: "s",
      user: "u",
      schema: validSchema,
    });
    expect(out).toEqual({ ok: true });
  });

  it("throws GeminiError on malformed JSON when no recoverable substring exists", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        candidates: [{ content: { parts: [{ text: "not json at all" }] } }],
      }),
    );
    await expect(
      callModelJson({ apiKey: "k", model: "m", system: "s", user: "u", schema: validSchema }),
    ).rejects.toBeInstanceOf(GeminiError);
  });

  it("maps 429 to a friendly rate-limit GeminiError", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: { message: "quota" } }, 429));
    await expect(
      callModelJson({ apiKey: "k", model: "m", system: "s", user: "u", schema: validSchema }),
    ).rejects.toMatchObject({ status: 429 });
  });

  it("maps 401 and 403 to a 502 GeminiError (auth message)", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: { message: "bad key" } }, 401));
    await expect(
      callModelJson({ apiKey: "k", model: "m", system: "s", user: "u", schema: validSchema }),
    ).rejects.toMatchObject({ status: 502 });
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: { message: "denied" } }, 403));
    await expect(
      callModelJson({ apiKey: "k", model: "m", system: "s", user: "u", schema: validSchema }),
    ).rejects.toMatchObject({ status: 502 });
  });

  it("throws GeminiError on empty/blocked content", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        candidates: [{ content: { parts: [{ text: "" }] }, finishReason: "SAFETY" }],
      }),
    );
    await expect(
      callModelJson({ apiKey: "k", model: "m", system: "s", user: "u", schema: validSchema }),
    ).rejects.toBeInstanceOf(GeminiError);
  });

  it("throws GeminiError on non-OK responses with a generic message", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: { message: "boom" } }, 500));
    await expect(
      callModelJson({ apiKey: "k", model: "m", system: "s", user: "u", schema: validSchema }),
    ).rejects.toBeInstanceOf(GeminiError);
  });
});
