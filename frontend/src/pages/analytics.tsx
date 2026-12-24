import { useMemo } from "react";
import { Flame, Trophy } from "lucide-react";
import AppShell from "@/components/app-shell";
import {
  useCompletionHistory,
  useCurrentUser,
  useHabits,
  useHabitStats,
} from "@/hooks/use-habits";
import { consistency, dailyCounts } from "@/lib/analytics";
import { getTodayDate } from "@/lib/dates";
import { getTargetDays } from "@/lib/habit-progress";
import type { Habit } from "@/types/odata";

const WINDOW_DAYS = 30;

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card p-5 ring-1 ring-border">
      <p className="font-display text-3xl font-bold text-foreground">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function HabitRow({ habit }: { habit: Habit }) {
  const { data, isPending, isError } = useHabitStats(habit.ID);
  const target = getTargetDays(habit);
  const done = data?.totalCompletions ?? 0;
  const percent = Math.min(100, Math.round((done / target) * 100));

  return (
    <li className="rounded-2xl bg-card p-5 ring-1 ring-border">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="font-semibold text-foreground">{habit.name}</h3>
        <span className="text-sm text-muted-foreground">
          {isPending ? "…" : isError ? "n/a" : `${done} of ${target} days`}
        </span>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-label={`${habit.name} progress`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      {data && (
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-warm" aria-hidden="true" />
            Current streak {data.currentStreak}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
            Longest streak {data.longestStreak}
          </span>
        </p>
      )}
    </li>
  );
}

export default function AnalyticsPage() {
  const { data: user } = useCurrentUser();
  const { data: habits, isLoading } = useHabits();
  const { data: history } = useCompletionHistory();

  const mine = useMemo(
    () => (history ?? []).filter((c) => c.user_ID === user?.ID),
    [history, user],
  );
  const series = useMemo(
    () => dailyCounts(mine, getTodayDate(), WINDOW_DAYS),
    [mine],
  );
  const lastWeek = series.slice(-7).reduce((sum, d) => sum + d.count, 0);
  const max = Math.max(1, ...series.map((d) => d.count));

  return (
    <AppShell
      active="analytics"
      title="Analytics"
      subtitle="Your check-ins over the last 30 days."
    >
      {isLoading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-card" />
      ) : !habits || habits.length === 0 ? (
        <div className="rounded-3xl bg-card p-10 text-center ring-1 ring-dashed ring-border">
          <p className="text-muted-foreground">
            Nothing to show yet. Create a habit and check in to see your
            progress here.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Tile label="Active habits" value={String(habits.length)} />
            <Tile label="Total check-ins" value={String(mine.length)} />
            <Tile label="Check-ins this week" value={String(lastWeek)} />
            <Tile
              label="Days active (30 days)"
              value={`${consistency(series)}%`}
            />
          </div>

          <section aria-labelledby="chart-heading">
            <h2 id="chart-heading" className="mb-3 text-xl font-semibold">
              Daily check-ins
            </h2>
            <div className="rounded-2xl bg-card p-5 ring-1 ring-border">
              <div
                className="flex h-36 items-end gap-1"
                role="img"
                aria-label={`Check-ins per day for the last ${WINDOW_DAYS} days: ${mine.length} in total`}
              >
                {series.map((d) => (
                  <div
                    key={d.date}
                    title={`${d.date}: ${d.count}`}
                    className={`flex-1 rounded-t-[4px] ${d.count > 0 ? "bg-primary" : "bg-secondary"}`}
                    style={{ height: `${d.count > 0 ? Math.max(12, (d.count / max) * 100) : 6}%` }}
                  />
                ))}
              </div>
              <div className="mt-2 flex justify-between text-xs text-text-muted">
                <span>{series[0].date}</span>
                <span>Today</span>
              </div>
            </div>
          </section>

          <section aria-labelledby="habits-heading">
            <h2 id="habits-heading" className="mb-3 text-xl font-semibold">
              By habit
            </h2>
            <ul className="space-y-3">
              {habits.map((h) => (
                <HabitRow key={h.ID} habit={h} />
              ))}
            </ul>
          </section>
        </div>
      )}
    </AppShell>
  );
}
