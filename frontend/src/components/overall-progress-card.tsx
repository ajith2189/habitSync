import { Link2, Users } from "lucide-react";
import CircularProgress from "./circular-progress";
import Avatar from "./avatar";
import type { User } from "@/types/odata";

interface OverallProgressCardProps {
  weeklyPercentage: number;
  networkUsers: User[];
  onShareClick: () => void;
}

export default function OverallProgressCard({
  weeklyPercentage,
  networkUsers,
  onShareClick,
}: OverallProgressCardProps) {
  const displayUsers = networkUsers.slice(0, 4);
  const extraCount = Math.max(0, networkUsers.length - 4);

  return (
    <div className="mb-8 rounded-3xl bg-secondary/70 p-6 lg:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5">
          <CircularProgress
            percentage={weeklyPercentage}
            size={88}
            strokeWidth={7}
            label={`${Math.round(weeklyPercentage)}%`}
          />
          <div>
            <p className="text-[22px] font-semibold text-foreground leading-tight">
              Overall Progress
            </p>
            <p className="text-sm text-muted-foreground mt-1">This Week</p>
          </div>
        </div>

        <div className="flex items-center gap-6 sm:gap-8">
          <div className="flex items-center gap-3">
            {networkUsers.length > 0 ? (
              <div className="flex -space-x-2">
                {displayUsers.map((u) => (
                  <Avatar
                    key={u.ID}
                    name={u.name}
                    size="sm"
                    className="ring-2 ring-secondary"
                  />
                ))}
                {extraCount > 0 && (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-muted-foreground ring-2 ring-secondary">
                    +{extraCount}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent">
                <Users className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-foreground">
                {networkUsers.length}
              </p>
              <p className="text-xs text-muted-foreground">Tracking together</p>
            </div>
          </div>

          <button
            onClick={onShareClick}
            className="flex items-center gap-2 rounded-full bg-card px-5 py-2.5 text-sm font-semibold text-primary shadow-sm transition-all hover:shadow-md"
          >
            <Link2 className="h-4 w-4" />
            Share Habit
          </button>
        </div>
      </div>
    </div>
  );
}
