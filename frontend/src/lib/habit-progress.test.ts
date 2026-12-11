import { describe, it, expect } from "vitest";
import {
  buildChain,
  getCurrentStreak,
  getDayNumber,
  getNudge,
  getStartDate,
  getTargetDays,
  isValidTargetDays,
  resolveTargetDays,
} from "./habit-progress";

const set = (...dates: string[]) => new Set(dates);

describe("getStartDate / getTargetDays", () => {
  it("prefers the stored start date", () => {
    expect(getStartDate({ startDate: "2026-12-01", createdAt: "2026-11-01T10:00:00Z" })).toBe("2026-12-01");
  });

  it("falls back to the creation date in the app time zone", () => {
    expect(getStartDate({ startDate: null, createdAt: "2026-12-01T23:30:00Z" })).toBe("2026-12-02");
  });

  it("defaults the target to 21 days", () => {
    expect(getTargetDays({})).toBe(21);
    expect(getTargetDays({ targetDays: 66 })).toBe(66);
  });
});

describe("getDayNumber", () => {
  it("is 1 on the start date and counts up", () => {
    expect(getDayNumber("2026-12-01", "2026-12-01")).toBe(1);
    expect(getDayNumber("2026-12-01", "2026-12-11")).toBe(11);
  });

  it("never goes below 1", () => {
    expect(getDayNumber("2026-12-05", "2026-12-01")).toBe(1);
  });
});

describe("buildChain", () => {
  const chain = buildChain(
    "2026-12-01",
    7,
    set("2026-12-01", "2026-12-02", "2026-12-04", "2026-12-05"),
    "2026-12-05",
  );

  it("has one cell per target day, numbered from 1", () => {
    expect(chain).toHaveLength(7);
    expect(chain[0]).toEqual({ date: "2026-12-01", dayNumber: 1, state: "done" });
    expect(chain[6].dayNumber).toBe(7);
  });

  it("marks past days done or missed, today, and future days", () => {
    expect(chain.map((d) => d.state)).toEqual([
      "done",
      "done",
      "missed",
      "done",
      "today-done",
      "future",
      "future",
    ]);
  });

  it("marks today as pending when not yet completed", () => {
    const pending = buildChain("2026-12-01", 3, set(), "2026-12-02");
    expect(pending.map((d) => d.state)).toEqual(["missed", "today", "future"]);
  });

  it("treats every day as future before the start date", () => {
    const early = buildChain("2026-12-10", 3, set(), "2026-12-01");
    expect(early.every((d) => d.state === "future")).toBe(true);
  });

  it("supports the 66 day automation target", () => {
    expect(buildChain("2026-12-01", 66, set(), "2026-12-01")).toHaveLength(66);
  });
});

describe("getCurrentStreak", () => {
  it("counts back from today when today is done", () => {
    expect(getCurrentStreak(set("2026-12-09", "2026-12-10", "2026-12-11"), "2026-12-11")).toBe(3);
  });

  it("keeps the streak alive until the day ends", () => {
    expect(getCurrentStreak(set("2026-12-09", "2026-12-10"), "2026-12-11")).toBe(2);
  });

  it("is zero after a missed day", () => {
    expect(getCurrentStreak(set("2026-12-08", "2026-12-09"), "2026-12-11")).toBe(0);
  });
});

describe("getNudge", () => {
  const base = { startDate: "2026-12-01", today: "2026-12-11" };

  it("urges recovery after a single miss (never miss twice)", () => {
    const nudge = getNudge({ ...base, completed: set("2026-12-08") });
    expect(nudge.tone).toBe("warning");
    expect(nudge.message).toMatch(/never miss twice/i);
  });

  it("warns that a streak is at stake", () => {
    const nudge = getNudge({ ...base, completed: set("2026-12-09", "2026-12-10") });
    expect(nudge.message).toMatch(/2-day streak is on the line/i);
  });

  it("uses a partner who already checked in as a social cue", () => {
    const nudge = getNudge({
      startDate: "2026-12-11",
      today: "2026-12-11",
      completed: set(),
      partner: { name: "Alice", doneToday: true },
    });
    expect(nudge.message).toBe("Alice already checked in. Your turn.");
  });

  it("encourages a small first step on day one", () => {
    const nudge = getNudge({ startDate: "2026-12-11", today: "2026-12-11", completed: set() });
    expect(nudge.message).toMatch(/day 1/i);
  });

  it("celebrates a check-in and mentions a partner who has not yet checked in", () => {
    const nudge = getNudge({
      ...base,
      completed: set("2026-12-11"),
      partner: { name: "Alice", doneToday: false },
    });
    expect(nudge.tone).toBe("success");
    expect(nudge.message).toMatch(/Alice still has to check in/);
  });

  it("celebrates a streak once checked in", () => {
    const nudge = getNudge({ ...base, completed: set("2026-12-10", "2026-12-11") });
    expect(nudge.message).toMatch(/2-day streak/);
  });

  it("does not shame a missed day before the habit started", () => {
    const nudge = getNudge({ startDate: "2026-12-11", today: "2026-12-11", completed: set() });
    expect(nudge.tone).toBe("neutral");
  });
});

describe("target day selection", () => {
  it("maps presets to 21 and 66 days", () => {
    expect(resolveTargetDays("formation", "")).toBe(21);
    expect(resolveTargetDays("automation", "")).toBe(66);
  });

  it("uses the typed value for a custom length", () => {
    expect(resolveTargetDays("custom", "40")).toBe(40);
  });

  it.each([
    [21, true],
    [66, true],
    [365, true],
    [20, false],
    [366, false],
    [30.5, false],
    [Number.NaN, false],
  ])("validates %s as %s", (days, valid) => {
    expect(isValidTargetDays(days)).toBe(valid);
  });
});
