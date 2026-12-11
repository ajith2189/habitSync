import { addDays, daysBetween, formatDate, getTodayDate } from "./dates";
import type { Habit } from "@/types/odata";

export const FORMATION_DAYS = 21;
export const AUTOMATION_DAYS = 66;
export const MIN_TARGET_DAYS = FORMATION_DAYS;
export const MAX_TARGET_DAYS = 365;

export type DurationChoice = "formation" | "automation" | "custom";

export function resolveTargetDays(choice: DurationChoice, custom: string): number {
  if (choice === "formation") return FORMATION_DAYS;
  if (choice === "automation") return AUTOMATION_DAYS;
  return Number(custom);
}

export function isValidTargetDays(days: number): boolean {
  return Number.isInteger(days) && days >= MIN_TARGET_DAYS && days <= MAX_TARGET_DAYS;
}

export type DayState = "done" | "missed" | "today" | "today-done" | "future";

export interface ChainDay {
  date: string;
  dayNumber: number;
  state: DayState;
}

export function getStartDate(
  habit: Pick<Habit, "startDate" | "createdAt">,
): string {
  if (habit.startDate) return habit.startDate;
  return habit.createdAt ? formatDate(new Date(habit.createdAt)) : getTodayDate();
}

export function getTargetDays(habit: Pick<Habit, "targetDays">): number {
  return habit.targetDays ?? FORMATION_DAYS;
}

export function getDayNumber(startDate: string, today: string): number {
  return Math.max(1, daysBetween(startDate, today) + 1);
}

export function buildChain(
  startDate: string,
  targetDays: number,
  completed: ReadonlySet<string>,
  today: string,
): ChainDay[] {
  return Array.from({ length: targetDays }, (_, index) => {
    const date = addDays(startDate, index);
    let state: DayState;
    if (date > today) state = "future";
    else if (date === today) state = completed.has(date) ? "today-done" : "today";
    else state = completed.has(date) ? "done" : "missed";
    return { date, dayNumber: index + 1, state };
  });
}

export function getCurrentStreak(
  completed: ReadonlySet<string>,
  today: string,
): number {
  let cursor = completed.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (completed.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export type NudgeTone = "success" | "warning" | "neutral";

export interface Nudge {
  tone: NudgeTone;
  message: string;
}

interface NudgeInput {
  today: string;
  startDate: string;
  completed: ReadonlySet<string>;
  partner?: { name: string; doneToday: boolean };
}

export function getNudge({
  today,
  startDate,
  completed,
  partner,
}: NudgeInput): Nudge {
  const streak = getCurrentStreak(completed, today);

  if (completed.has(today)) {
    if (partner && !partner.doneToday) {
      return {
        tone: "success",
        message: `Done for today. ${partner.name} still has to check in.`,
      };
    }
    return {
      tone: "success",
      message:
        streak >= 2
          ? `${streak}-day streak. Come back tomorrow to keep the chain going.`
          : "Checked in. Come back tomorrow to build your chain.",
    };
  }

  const yesterday = addDays(today, -1);
  if (yesterday >= startDate && !completed.has(yesterday)) {
    return {
      tone: "warning",
      message:
        "Never miss twice. One check-in today puts you straight back on track.",
    };
  }
  if (streak > 0) {
    return {
      tone: "warning",
      message: `Your ${streak}-day streak is on the line. Check in today to extend it.`,
    };
  }
  if (partner?.doneToday) {
    return {
      tone: "neutral",
      message: `${partner.name} already checked in. Your turn.`,
    };
  }
  return {
    tone: "neutral",
    message:
      today === startDate
        ? "Day 1. Starting is the hardest part, so keep it small."
        : "Check in today to keep the chain growing.",
  };
}
