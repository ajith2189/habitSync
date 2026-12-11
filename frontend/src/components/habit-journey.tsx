import { useMemo } from "react";
import { PartyPopper } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useCompletionHistory,
  useUpdateHabit,
} from "@/hooks/use-habits";
import { getTodayDate } from "@/lib/dates";
import {
  AUTOMATION_DAYS,
  FORMATION_DAYS,
  buildChain,
  getDayNumber,
  getNudge,
  getStartDate,
  getTargetDays,
} from "@/lib/habit-progress";
import CompletionChain from "./completion-chain";
import type { Habit, User } from "@/types/odata";

export interface JourneyParticipant {
  user: User;
  completedToday: boolean;
  isCurrentUser: boolean;
}

const TONE_STYLES = {
  success: "text-emerald-700",
  warning: "text-amber-700",
  neutral: "text-muted-foreground",
} as const;

export default function HabitJourney({
  habit,
  participants,
}: {
  habit: Habit;
  participants: JourneyParticipant[];
}) {
  const { data: history } = useCompletionHistory();
  const updateHabit = useUpdateHabit();

  const today = getTodayDate();
  const startDate = getStartDate(habit);
  const targetDays = getTargetDays(habit);
  const dayNumber = getDayNumber(startDate, today);

  const datesByUser = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const c of history ?? []) {
      if (c.habit_ID !== habit.ID) continue;
      const dates = map.get(c.user_ID) ?? new Set<string>();
      dates.add(String(c.date).slice(0, 10));
      map.set(c.user_ID, dates);
    }
    return map;
  }, [history, habit.ID]);

  const rows = participants.map((p) => ({
    id: p.user.ID,
    label: p.isCurrentUser ? "You" : p.user.name.split(" ")[0],
    days: buildChain(
      startDate,
      targetDays,
      datesByUser.get(p.user.ID) ?? new Set<string>(),
      today,
    ),
  }));

  const me = participants.find((p) => p.isCurrentUser);
  const partner = participants.find((p) => !p.isCurrentUser);
  const myDates = (me && datesByUser.get(me.user.ID)) ?? new Set<string>();
  const myDone = rows
    .find((r) => r.id === me?.user.ID)
    ?.days.filter((d) => d.state === "done" || d.state === "today-done").length ?? 0;

  const nudge = getNudge({
    today,
    startDate,
    completed: myDates,
    partner: partner && {
      name: partner.user.name.split(" ")[0],
      doneToday: partner.completedToday,
    },
  });

  const finished =
    dayNumber > targetDays ||
    (dayNumber === targetDays && myDates.has(today));
  const isOwner = me?.user.ID === habit.owner_ID;
  const canExtend = isOwner && targetDays < AUTOMATION_DAYS;
  const milestones = [FORMATION_DAYS, AUTOMATION_DAYS].filter(
    (m) => m <= targetDays,
  );

  const progress = Math.min(100, (myDone / targetDays) * 100);
  const daysLeft = Math.max(0, targetDays - dayNumber);

  return (
    <section aria-label="Habit journey" className="border-t border-border/60 px-5 py-4 lg:px-6">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-semibold text-foreground">
          Day {Math.min(dayNumber, targetDays)} of {targetDays}
        </p>
        <p className="text-xs text-text-muted">
          {finished
            ? "Challenge complete"
            : `${daysLeft} ${daysLeft === 1 ? "day" : "days"} to go`}
        </p>
      </div>

      <div
        role="progressbar"
        aria-label="Your completed days"
        aria-valuemin={0}
        aria-valuemax={targetDays}
        aria-valuenow={myDone}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-border"
      >
        <div
          className="h-full rounded-full bg-success transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="mt-1 text-xs text-text-muted">
        {myDone} of {targetDays} days completed
      </p>

      <div className="mt-3">
        <CompletionChain rows={rows} milestones={milestones} />
      </div>

      <p className={cn("mt-3 text-[13px] font-medium", TONE_STYLES[nudge.tone])}>
        {nudge.message}
      </p>

      {finished && (
        <div className="mt-3 flex items-start gap-3 rounded-2xl bg-success/10 p-3.5">
          <PartyPopper className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
          <div className="text-[13px] text-foreground">
            <p className="font-semibold">
              {targetDays >= AUTOMATION_DAYS
                ? `${targetDays} days done. This habit is now part of your routine.`
                : `${targetDays} days done. You have built the habit.`}
            </p>
            {canExtend && (
              <>
                <p className="mt-0.5 text-text-muted">
                  Studies suggest it takes about {AUTOMATION_DAYS} days on average
                  for a habit to become automatic.
                </p>
                <button
                  onClick={() =>
                    updateHabit.mutate({
                      id: habit.ID,
                      data: { targetDays: AUTOMATION_DAYS },
                    })
                  }
                  disabled={updateHabit.isPending}
                  className="mt-2 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
                >
                  Extend to {AUTOMATION_DAYS} days
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
