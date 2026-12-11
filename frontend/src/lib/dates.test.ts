import { describe, it, expect } from "vitest";
import {
  addDays,
  daysBetween,
  formatDate,
  getTodayDate,
  getWeekProgress,
} from "./dates";

describe("getTodayDate", () => {
  it("uses the app time zone, not the UTC date", () => {
    expect(getTodayDate(new Date("2026-12-11T23:30:00Z"))).toBe("2026-12-12");
  });
});

describe("formatDate", () => {
  it("respects an explicit time zone", () => {
    const instant = new Date("2026-12-11T23:30:00Z");
    expect(formatDate(instant, "America/New_York")).toBe("2026-12-11");
  });
});

describe("getWeekProgress", () => {
  it("starts the week on Monday", () => {
    expect(getWeekProgress(new Date("2026-12-09T12:00:00Z"))).toEqual({
      startDate: "2026-12-07",
      endDate: "2026-12-09",
      daysElapsed: 3,
    });
  });

  it("counts Monday as day one", () => {
    expect(getWeekProgress(new Date("2026-12-07T12:00:00Z")).daysElapsed).toBe(1);
  });

  it("counts Sunday as day seven", () => {
    expect(getWeekProgress(new Date("2026-12-13T12:00:00Z"))).toEqual({
      startDate: "2026-12-07",
      endDate: "2026-12-13",
      daysElapsed: 7,
    });
  });

  it("crosses month boundaries", () => {
    expect(getWeekProgress(new Date("2026-12-02T12:00:00Z")).startDate).toBe(
      "2026-11-30",
    );
  });

  it("follows the app time zone near midnight", () => {
    // Sunday 23:30 UTC is already Monday in Berlin
    expect(getWeekProgress(new Date("2026-12-13T23:30:00Z"))).toEqual({
      startDate: "2026-12-14",
      endDate: "2026-12-14",
      daysElapsed: 1,
    });
  });
});

describe("addDays", () => {
  it("adds and subtracts across month and year boundaries", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-12-11", 0)).toBe("2026-12-11");
  });
});

describe("daysBetween", () => {
  it("counts whole days, signed", () => {
    expect(daysBetween("2026-12-01", "2026-12-11")).toBe(10);
    expect(daysBetween("2026-12-11", "2026-12-01")).toBe(-10);
    expect(daysBetween("2026-12-11", "2026-12-11")).toBe(0);
  });

  it("is not thrown off by daylight saving changes", () => {
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
    expect(daysBetween("2026-10-24", "2026-10-26")).toBe(2);
  });
});
