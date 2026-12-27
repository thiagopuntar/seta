import { describe, expect, it } from "vitest";
import { getIsoWeekNumber } from "./athlete-week";

describe("getIsoWeekNumber", () => {
  it("uses ISO weeks that begin on Monday", () => {
    expect(getIsoWeekNumber(new Date(2026, 11, 28))).toBe(53);
    expect(getIsoWeekNumber(new Date(2027, 0, 3))).toBe(53);
    expect(getIsoWeekNumber(new Date(2027, 0, 4))).toBe(1);
  });

  it("handles years whose first days belong to the previous ISO year", () => {
    expect(getIsoWeekNumber(new Date(2021, 0, 1))).toBe(53);
    expect(getIsoWeekNumber(new Date(2021, 0, 4))).toBe(1);
  });

  it("does not shift the result across daylight saving boundaries", () => {
    expect(getIsoWeekNumber(new Date(2018, 10, 4))).toBe(44);
  });
});
