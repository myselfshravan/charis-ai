import { describe, expect, it } from "vitest";
import { extractContent, isFabricated } from "../server/chat-core.js";

describe("extractContent", () => {
  it("prefers output_text when present", () => {
    expect(extractContent({ output_text: "hi", output: [] })).toBe("hi");
  });

  it("joins assistant message parts and skips tool calls", () => {
    const data = {
      output: [
        { type: "mcp_call", name: "execute_sql" },
        { type: "message", role: "assistant", content: [{ text: "Top picks" }, { output_text: "for you" }] },
      ],
    };
    expect(extractContent(data)).toBe("Top picks\nfor you");
  });

  it("returns an empty string when the model said nothing", () => {
    expect(extractContent({})).toBe("");
  });
});

describe("isFabricated", () => {
  const products = '```json\n[{"name":"Tee"}]\n```';
  it("flags product cards produced without a catalog tool call", () => {
    expect(isFabricated(products, false)).toBe(true);
    expect(isFabricated(products, true)).toBe(false);
  });
  it("flags placeholder URLs even after a tool call", () => {
    expect(isFabricated("see https://example.com/p/1", true)).toBe(true);
  });
  it("lets plain answers through", () => {
    expect(isFabricated("Zara has 120 items in stock.", false)).toBe(false);
    expect(isFabricated("", false)).toBe(false);
  });
});
