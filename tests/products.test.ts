import { describe, expect, it } from "vitest";
import { discountPct, formatINR, parseReply } from "@/lib/products";

describe("parseReply", () => {
  it("splits prose from a fenced product block", () => {
    const content =
      'Here are some picks:\n\n```json\n[{"name":"Linen Shirt","brand":"Rare Rabbit","price":2499}]\n```';
    const { text, products } = parseReply(content);
    expect(text).toBe("Here are some picks:");
    expect(products).toEqual([{ name: "Linen Shirt", brand: "Rare Rabbit", price: 2499 }]);
  });

  it("accepts a { products: [...] } wrapper", () => {
    const { products } = parseReply('```json\n{"products":[{"name":"Tee"}]}\n```');
    expect(products.map((p) => p.name)).toEqual(["Tee"]);
  });

  it("keeps non-product json in the text so data is never dropped", () => {
    const content = 'Brand split:\n```json\n[{"brand":"Zara","count":12}]\n```';
    const { text, products } = parseReply(content);
    expect(products).toEqual([]);
    expect(text).toContain('"count":12');
  });

  it("falls back to plain text on malformed json", () => {
    const { text, products } = parseReply("oops\n```json\n[{name:]\n```");
    expect(products).toEqual([]);
    expect(text.startsWith("oops")).toBe(true);
  });

  it("returns plain markdown untouched", () => {
    expect(parseReply("  | a | b |  ")).toEqual({ text: "| a | b |", products: [] });
  });
});

describe("discountPct", () => {
  it("prefers the model's value", () => {
    expect(discountPct({ name: "x", discount_pct: 30.6, price: 100, original_price: 200 })).toBe(31);
  });
  it("derives it from price and original price", () => {
    expect(discountPct({ name: "x", price: 750, original_price: 1000 })).toBe(25);
  });
  it("is null when there is no discount", () => {
    expect(discountPct({ name: "x", price: 1000, original_price: 1000 })).toBeNull();
    expect(discountPct({ name: "x", price: 1000 })).toBeNull();
  });
});

describe("formatINR", () => {
  it("uses Indian digit grouping and rounds", () => {
    expect(formatINR(123456.7)).toBe("₹1,23,457");
  });
});
