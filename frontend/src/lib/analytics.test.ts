import { describe, it, expect } from "vitest";
import { consistency, dailyCounts } from "./analytics";

describe("dailyCounts", () => {
  it("returns one entry per day ending today, oldest first", () => {
    const series = dailyCounts([], "2026-12-24", 3);
    expect(series.map((d) => d.date)).toEqual(["2026-12-22", "2026-12-23", "2026-12-24"]);
  });

  it("counts check-ins per day and ignores days outside the window", () => {
    const series = dailyCounts(
      [{ date: "2026-12-24" }, { date: "2026-12-24" }, { date: "2026-12-22" }, { date: "2026-01-01" }],
      "2026-12-24",
      3,
    );
    expect(series.map((d) => d.count)).toEqual([1, 0, 2]);
  });
});

describe("consistency", () => {
  it("is the percentage of days with a check-in", () => {
    expect(consistency([{ date: "a", count: 2 }, { date: "b", count: 0 }, { date: "c", count: 1 }, { date: "d", count: 0 }])).toBe(50);
  });

  it("is 0 for an empty window", () => {
    expect(consistency([])).toBe(0);
  });
});
