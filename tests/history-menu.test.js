import { describe, it, expect } from "vitest";
import { dayLabel } from "../src/history-menu.js";

// Dates are built from local parts so the tests give the same answer in any time zone.
const at = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const now = at(2026, 11, 29, 15, 30);

describe("dayLabel", () => {
  it("says Today for any time on the same calendar day", () => {
    expect(dayLabel(at(2026, 11, 29, 0, 1), now)).toBe("Today");
    expect(dayLabel(at(2026, 11, 29, 15, 0), now)).toBe("Today");
  });
  it("says Yesterday for the day before, even a few minutes before midnight", () => {
    expect(dayLabel(at(2026, 11, 28, 23, 59), now)).toBe("Yesterday");
    expect(dayLabel(at(2026, 11, 28, 0, 5), now)).toBe("Yesterday");
  });
  it("uses day and month for older dates this year", () => {
    expect(dayLabel(at(2026, 11, 27), now)).toBe("Nov 27");
    expect(dayLabel(at(2026, 1, 5), now)).toBe("Jan 5");
  });
  it("adds the year for dates in earlier years", () => {
    expect(dayLabel(at(2025, 12, 31), now)).toBe("Dec 31, 2025");
  });
  it("treats a time in the future as Today", () => {
    expect(dayLabel(at(2026, 12, 2), now)).toBe("Today");
  });
  it("returns an empty label for missing or invalid times", () => {
    for (const bad of [0, -5, NaN, undefined, null, "yesterday"]) expect(dayLabel(bad, now)).toBe("");
  });
});
