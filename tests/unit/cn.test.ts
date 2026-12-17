import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils/cn";

describe("cn", () => {
  it("keeps type-scale classes next to text colors", () => {
    expect(cn("text-label", "text-[var(--pill-blue-ink)]")).toBe("text-label text-[var(--pill-blue-ink)]");
    expect(cn("text-caption text-muted")).toBe("text-caption text-muted");
  });
  it("still dedupes conflicting sizes", () => {
    expect(cn("text-caption", "text-dense")).toBe("text-dense");
  });
});
