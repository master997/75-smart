import { expect, it } from "vitest";
import quotes from "../quotes.json";

it("every quote appears once and has a source and a link", () => {
  for (const quote of quotes) {
    expect(Object.values(quote).every((value) => value.trim())).toBe(true);
    expect(quote.url).toMatch(/^https:/);
  }
  expect(new Set(quotes.map((quote) => quote.text)).size).toBe(quotes.length);
});
