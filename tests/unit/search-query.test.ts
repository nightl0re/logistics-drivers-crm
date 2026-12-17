import { describe, expect, it } from "vitest";
import { escapeLike, normalizeSearch } from "@/lib/search/query";

describe("normalizeSearch", () => {
  it.each([
    [undefined, null],
    [null, null],
    ["", null],
    ["   ", null],
    ["(312) 555-0101", "3125550101"],
    ["+1 312.555.0101", "13125550101"],
    ["555", "555"],
    ["  Alex   SAMPLE ", "alex sample"],
    ["alex@example.test", "alex@example.test"],
    ["()-", null],
  ])("%j → %j", (input, expected) => {
    expect(normalizeSearch(input)).toBe(expected);
  });

  it("caps very long input", () => {
    expect(normalizeSearch("a".repeat(500))?.length).toBe(100);
  });
});

describe("escapeLike", () => {
  it("escapes wildcards and backslashes", () => {
    expect(escapeLike("50%_off\\")).toBe("50\\%\\_off\\\\");
  });
});
