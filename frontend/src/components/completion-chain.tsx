import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChainDay, DayState } from "@/lib/habit-progress";

export interface ChainRow {
  id: string;
  label: string;
  days: ChainDay[];
}

const CELL_STYLES: Record<DayState, string> = {
  done: "bg-success text-white",
  "today-done": "bg-success text-white ring-2 ring-success/30",
  today: "bg-card ring-2 ring-primary",
  missed: "bg-pending/40",
  future: "border border-dashed border-pending/70",
};

const STATE_LABEL: Record<DayState, string> = {
  done: "completed",
  "today-done": "completed today",
  today: "today, not yet done",
  missed: "missed",
  future: "upcoming",
};

export default function CompletionChain({
  rows,
  milestones,
}: {
  rows: ChainRow[];
  milestones: number[];
}) {
  return (
    <div className="space-y-2.5">
      {rows.map((row) => {
        const doneCount = row.days.filter(
          (d) => d.state === "done" || d.state === "today-done",
        ).length;
        return (
          <div key={row.id} className="flex items-start gap-3">
            <span className="w-12 shrink-0 truncate pt-0.5 text-xs font-medium text-text-muted">
              {row.label}
            </span>
            <div
              role="img"
              aria-label={`${row.label}: ${doneCount} of ${row.days.length} days completed`}
              className="flex flex-wrap gap-1"
            >
              {row.days.map((day) => (
                <span
                  key={day.date}
                  title={`Day ${day.dayNumber} · ${day.date} · ${STATE_LABEL[day.state]}`}
                  className={cn(
                    "flex h-[18px] w-[18px] items-center justify-center",
                    milestones.includes(day.dayNumber)
                      ? "rounded-full"
                      : "rounded-md",
                    CELL_STYLES[day.state],
                  )}
                >
                  {(day.state === "done" || day.state === "today-done") && (
                    <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  )}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
