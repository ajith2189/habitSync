import { Flame, Target, Trophy, type LucideIcon } from "lucide-react";
import { useHabitStats } from "@/hooks/use-habits";

interface StatTileProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

function StatTile({ icon: Icon, label, value }: StatTileProps) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1 rounded-xl bg-background/60 px-3 py-3">
      <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
      <p className="text-lg font-bold leading-none text-foreground">{value}</p>
      <p className="text-[11px] text-text-muted">{label}</p>
    </div>
  );
}

const formatDays = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

export default function HabitStatsPanel({ habitId }: { habitId: string }) {
  const { data, isPending, isError } = useHabitStats(habitId);

  if (isError) {
    return (
      <p className="mt-4 text-[13px] text-text-muted">
        Stats are unavailable right now.
      </p>
    );
  }

  if (isPending) {
    return (
      <div
        className="mt-4 h-[76px] animate-pulse rounded-xl bg-background/60"
        aria-label="Loading stats"
      />
    );
  }

  return (
    <section className="mt-4" aria-label="Your stats">
      <p className="mb-2 text-sm font-semibold text-foreground">Your stats</p>
      <div className="flex gap-2.5">
        <StatTile
          icon={Flame}
          label="Current streak"
          value={formatDays(data.currentStreak)}
        />
        <StatTile
          icon={Trophy}
          label="Best streak"
          value={formatDays(data.longestStreak)}
        />
        <StatTile
          icon={Target}
          label="Completion rate"
          value={`${Math.round(data.completionPercentage)}%`}
        />
      </div>
    </section>
  );
}
