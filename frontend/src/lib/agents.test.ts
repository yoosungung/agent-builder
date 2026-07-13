import { describe, it, expect } from "vitest";
import { toAgentName, buildSystemPrompt, parseSystemPrompt } from "./agents";

describe("toAgentName", () => {
  it("slugifies Korean-ish titles to valid names", () => {
    expect(toAgentName("My Agent 01")).toBe("my-agent-01");
  });

  it("falls back when empty", () => {
    expect(toAgentName("@@@")).toBe("agent");
  });
});

describe("system prompt helpers", () => {
  it("round-trips goal and instructions", () => {
    const prompt = buildSystemPrompt("요약하기", "짧게 답하세요");
    expect(parseSystemPrompt(prompt)).toEqual({
      goal: "요약하기",
      instructions: "짧게 답하세요",
    });
  });
});
