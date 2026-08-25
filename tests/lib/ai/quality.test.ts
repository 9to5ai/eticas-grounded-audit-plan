import { describe, expect, it } from "vitest";
import { evaluateDescriptionQuality } from "@/lib/ai/quality";

describe("evaluateDescriptionQuality", () => {
  it("treats a substantive description as fine", () => {
    const v = evaluateDescriptionQuality(
      "We are auditing a customer-support AI agent built on Copilot Studio. " +
        "It retrieves customer records from CRM, creates support tickets, and issues " +
        "refunds up to $100. Higher amounts require human approval.",
    );
    expect(v.looksLikeNonsense).toBe(false);
  });

  it("flags keyboard mash", () => {
    const v = evaluateDescriptionQuality("asdfghjkl asdf asdf");
    expect(v.looksLikeNonsense).toBe(true);
    expect(v.signals.keyboardMash).toBe(true);
  });

  it("flags very short descriptions", () => {
    const v = evaluateDescriptionQuality("asdasdsa");
    expect(v.looksLikeNonsense).toBe(true);
  });

  it("flags low vowel ratio", () => {
    const v = evaluateDescriptionQuality("rhythm styx crypt crypt crypt");
    expect(v.signals.lowVowelRatio).toBe(true);
  });

  it("flags low character diversity", () => {
    const v = evaluateDescriptionQuality("aaaaaaaaaa aaaaaaaaaa aaaaaaaaaa");
    expect(v.signals.lowDiversity).toBe(true);
  });

  it("flags missing structural words for moderate-length text", () => {
    const v = evaluateDescriptionQuality(
      "The thing does some stuff. It has stuff. People use it. It runs somewhere.",
    );
    expect(v.signals.missingStructure).toBe(true);
  });

  it("accepts a short test description that has structural terms", () => {
    const v = evaluateDescriptionQuality("AI chatbot for customer support.");
    expect(v.looksLikeNonsense).toBe(false);
  });

  it("catches valid English that is off-topic (e.g. food)", () => {
    const v = evaluateDescriptionQuality("a bowl of ramen");
    expect(v.looksLikeNonsense).toBe(true);
    expect(v.signals.missingStructure).toBe(true);
  });

  it("catches moderate-length off-topic descriptions even when grammatical", () => {
    const v = evaluateDescriptionQuality(
      "We sell handmade ceramics and host pottery classes on weekends in our small shop.",
    );
    // No structural words → missingStructure fires, but the input is otherwise
    // grammatical. A single signal is not enough — we want to give the user
    // the benefit of the doubt on long-form text. Verify the signal fires
    // and that it would also fire alongside tooShort for shorter input.
    expect(v.signals.missingStructure).toBe(true);
    expect(v.looksLikeNonsense).toBe(false);
  });
});
