import { describe, it, expect } from "vitest";
import { parseChatSseBlock } from "./chatStream";

describe("parseChatSseBlock", () => {
  it("parses text deltas", () => {
    expect(parseChatSseBlock('data: {"text":"안녕"}')).toEqual({ text: "안녕" });
  });

  it("parses done sentinel", () => {
    expect(parseChatSseBlock("data: [DONE]")).toEqual({ done: true });
  });

  it("parses errors", () => {
    expect(parseChatSseBlock('data: {"error":"fail"}')).toEqual({ error: "fail" });
  });
});
