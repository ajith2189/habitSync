import { addDays } from "./dates";
import type { Completion } from "@/types/odata";

export interface DayCount {
  date: string;
  count: number;
}

/** One entry per day for the last `days` days ending today, oldest first. */
export function dailyCounts(
  completions: Pick<Completion, "date">[],
  today: string,
  days: number,
): DayCount[] {
  const counts = new Map<string, number>();
  for (const c of completions) counts.set(c.date, (counts.get(c.date) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - (days - 1));
    return { date, count: counts.get(date) ?? 0 };
  });
}

/** Share of the days in the window with at least one check-in, 0-100. */
export function consistency(series: DayCount[]): number {
  if (series.length === 0) return 0;
  return Math.round(
    (series.filter((d) => d.count > 0).length / series.length) * 100,
  );
}
