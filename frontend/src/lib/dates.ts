const TIME_ZONE: string = import.meta.env.VITE_APP_TIMEZONE || "Europe/Berlin";

export function formatDate(date: Date, timeZone: string = TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function getTodayDate(now: Date = new Date()): string {
  return formatDate(now);
}

export interface WeekProgress {
  startDate: string;
  endDate: string;
  daysElapsed: number;
}

/** The ISO week (Monday start) up to and including today, in the app time zone. */
export function getWeekProgress(now: Date = new Date()): WeekProgress {
  const endDate = getTodayDate(now);
  const [year, month, day] = endDate.split("-").map(Number);
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const daysElapsed = dayOfWeek === 0 ? 7 : dayOfWeek;
  const start = new Date(Date.UTC(year, month - 1, day - (daysElapsed - 1)));
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate,
    daysElapsed,
  };
}

function toUTC(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function addDays(date: string, days: number): string {
  return new Date(toUTC(date) + days * 86_400_000).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUTC(to) - toUTC(from)) / 86_400_000);
}
