import { describe, expect, it } from "vitest";
import { daysBetween, followUpLabel, followUpState, shortDate, todayIn } from "@/lib/dates";

describe("todayIn", () => {
  it("uses the workspace timezone, not UTC", () => {
    // 03:30 UTC on Dec 18 is still Dec 17 in Chicago (UTC-6).
    const now = new Date("2026-12-18T03:30:00Z");
    expect(todayIn("America/Chicago", now)).toBe("2026-12-17");
    expect(todayIn("UTC", now)).toBe("2026-12-18");
  });
});

describe("daysBetween", () => {
  it("counts calendar days across a DST change", () => {
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
    expect(daysBetween("2026-11-02", "2026-10-31")).toBe(-2);
  });
  it("crosses year boundaries", () => {
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
  });
});

describe("followUpState / followUpLabel", () => {
  const today = "2026-12-17";
  it.each([
    [null, null, "—"],
    ["2026-12-17", "today", "Today"],
    ["2026-12-18", "upcoming", "Tomorrow"],
    ["2026-12-16", "overdue", "Yesterday"],
    ["2026-12-14", "overdue", "3 days overdue"],
    ["2026-12-19", "upcoming", "Sat, Dec 19"],
  ])("%s", (date, state, label) => {
    expect(followUpState(date, today)).toBe(state);
    expect(followUpLabel(date, today)).toBe(label);
  });
});

describe("shortDate", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  it("omits the year for this year", () => {
    expect(shortDate("2026-03-05T15:00:00Z", "America/Chicago", now)).toBe("Mar 5");
  });
  it("shows the year for other years", () => {
    expect(shortDate("2025-03-05T15:00:00Z", "America/Chicago", now)).toBe("Mar 5, 2025");
  });
  it("handles null", () => {
    expect(shortDate(null, "America/Chicago", now)).toBe("—");
  });
});
