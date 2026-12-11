import { useState } from "react";
import { Archive, ChevronDown, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { getHabitIcon } from "@/lib/icons";
import { getTargetDays } from "@/lib/habit-progress";
import { useCompletionHistory, useUpdateHabit } from "@/hooks/use-habits";
import type { Habit } from "@/types/odata";

export default function ArchivedHabits({
  habits,
  currentUserId,
}: {
  habits: Habit[];
  currentUserId: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const { data: history } = useCompletionHistory();
  const updateHabit = useUpdateHabit();

  if (habits.length === 0) return null;

  const completedDays = (habit: Habit) =>
    new Set(
      (history ?? [])
        .filter((c) => c.habit_ID === habit.ID && c.user_ID === currentUserId)
        .map((c) => String(c.date).slice(0, 10)),
    ).size;

  return (
    <section className="mt-8" aria-label="Archived habits">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <Archive className="h-4 w-4" aria-hidden="true" />
        Archived habits ({habits.length})
        <ChevronDown
          className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul className="mt-3 space-y-2.5">
          {habits.map((habit) => {
            const Icon = getHabitIcon(habit.name);
            const isOwner = habit.owner_ID === currentUserId;
            return (
              <li
                key={habit.ID}
                className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 ring-1 ring-border"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-muted-foreground">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {habit.name}
                  </p>
                  <p className="text-xs text-text-muted">
                    You completed {completedDays(habit)} of{" "}
                    {getTargetDays(habit)} days
                  </p>
                </div>
                {isOwner ? (
                  <button
                    onClick={() =>
                      updateHabit.mutate({
                        id: habit.ID,
                        data: { archived: false },
                      })
                    }
                    disabled={updateHabit.isPending}
                    aria-label={`Restore ${habit.name}`}
                    className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-primary hover:bg-accent transition-colors disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Restore
                  </button>
                ) : (
                  <span className="text-xs text-text-muted">Archived by owner</span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {updateHabit.error && (
        <p className="mt-2 text-sm text-destructive">
          {updateHabit.error.message}
        </p>
      )}
    </section>
  );
}
