import { useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  Link2,
  Settings as SettingsIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getHabitIcon } from "@/lib/icons";
import {
  useCreateInvitation,
  useHabitInvitations,
  useToggleCompletion,
} from "@/hooks/use-habits";
import CircularProgress from "./circular-progress";
import HabitStatsPanel from "./habit-stats-panel";
import HabitJourney from "./habit-journey";
import Avatar from "./avatar";
import type { Habit, User } from "@/types/odata";

interface ParticipantInfo {
  user: User;
  completedToday: boolean;
  isCurrentUser: boolean;
}

interface HabitCardProps {
  habit: Habit;
  participants: ParticipantInfo[];
  currentUserCompleted: boolean;
  onOpenDetail: () => void;
}

export default function HabitCard({
  habit,
  participants,
  currentUserCompleted,
  onOpenDetail,
}: HabitCardProps) {
  const [expanded, setExpanded] = useState(false);
  const toggle = useToggleCompletion();
  const createInvitation = useCreateInvitation();
  const { data: invitations } = useHabitInvitations(expanded ? habit.ID : undefined);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const Icon = getHabitIcon(habit.name);
  const completedCount = participants.filter((p) => p.completedToday).length;
  const totalCount = participants.length;
  const percentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  const allDone = totalCount > 0 && completedCount === totalCount;

  const otherParticipants = participants.filter((p) => !p.isCurrentUser);
  const sharingText =
    otherParticipants.length === 0
      ? "Personal habit"
      : otherParticipants.length === 1
        ? `With ${otherParticipants[0].user.name}`
        : `With ${otherParticipants.map((p) => p.user.name).join(", ")}`;

  const pendingInvitations =
    invitations?.filter((i) => i.status === "PENDING") ?? [];

  const copyToken = async (token: string) => {
    const url = `${window.location.origin}/invite/${token}`;
    await navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleCreateInvite = async () => {
    await createInvitation.mutateAsync(habit.ID);
  };

  return (
    <div
      className={cn(
        "rounded-3xl bg-card shadow-sm transition-all duration-200",
        allDone ? "ring-1 ring-success/30" : "ring-1 ring-transparent",
        "hover:shadow-md",
      )}
      style={{ animation: "fade-in 0.3s ease-out" }}
    >
      <div className="flex items-center gap-4 p-5 lg:p-6">
        {/* Habit Icon */}
        <button
          onClick={() => toggle.mutate(habit.ID)}
          disabled={toggle.isPending}
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-all",
            currentUserCompleted
              ? "bg-success/10 text-success"
              : "bg-accent text-primary",
            toggle.isPending && "opacity-50",
          )}
          aria-label={
            currentUserCompleted ? "Mark as incomplete" : "Mark as done"
          }
        >
          {currentUserCompleted ? (
            <Check className="h-6 w-6" strokeWidth={2.5} />
          ) : (
            <Icon className="h-6 w-6" />
          )}
        </button>

        {/* Habit Info + Participants */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3
                className={cn(
                  "text-lg font-semibold leading-tight",
                  currentUserCompleted
                    ? "text-success"
                    : "text-foreground",
                )}
              >
                {habit.name}
              </h3>
              <p className="mt-0.5 text-[13px] text-text-muted">{sharingText}</p>
            </div>
          </div>

          {/* Inline Participant Status */}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {participants.slice(0, 5).map((p) => (
              <div key={p.user.ID} className="flex items-center gap-1.5">
                <div className="relative">
                  <Avatar name={p.user.name} size="xs" />
                  <div
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-card",
                      p.completedToday ? "bg-success" : "bg-pending",
                    )}
                  >
                    {p.completedToday && (
                      <Check className="h-2 w-2 text-white" strokeWidth={3} />
                    )}
                  </div>
                </div>
                <span className="text-[13px] text-secondary-foreground">
                  {p.isCurrentUser ? "You" : p.user.name.split(" ")[0]}
                </span>
              </div>
            ))}
            {participants.length > 5 && (
              <span className="text-xs text-text-muted">
                +{participants.length - 5}
              </span>
            )}
          </div>
        </div>

        {/* Right: Progress + Chevron */}
        <div className="flex items-center gap-3 shrink-0">
          <CircularProgress
            percentage={percentage}
            size={52}
            strokeWidth={4}
            label={`${completedCount}/${totalCount}`}
          />
          <button
            onClick={() => setExpanded(!expanded)}
            aria-label={expanded ? "Collapse" : "Expand"}
            className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted transition-all hover:bg-accent hover:text-foreground"
          >
            <ChevronDown
              className={cn(
                "h-5 w-5 transition-transform duration-200",
                expanded && "rotate-180",
              )}
            />
          </button>
        </div>
      </div>

      <HabitJourney habit={habit} participants={participants} />

      {/* Expanded Content */}
      <div
        className={cn(
          "overflow-hidden transition-all duration-300 ease-out",
          expanded ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0 pointer-events-none",
        )}
      >
        <div className="border-t border-border/60 px-5 py-5 lg:px-6">
          <p className="text-sm font-semibold text-foreground mb-3">
            Today's Progress
          </p>

          <div className="space-y-2.5">
            {participants.map((p) => (
              <div
                key={p.user.ID}
                className="flex items-center justify-between rounded-xl bg-background/60 px-4 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <Avatar name={p.user.name} size="sm" />
                  <span className="text-sm font-medium text-foreground">
                    {p.isCurrentUser ? "You" : p.user.name}
                  </span>
                  {p.isCurrentUser && (
                    <span className="text-[11px] text-text-muted">(You)</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {p.completedToday ? (
                    <>
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-success">
                        <Check
                          className="h-3 w-3 text-white"
                          strokeWidth={3}
                        />
                      </div>
                      <span className="text-sm font-medium text-success">
                        Completed
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="h-5 w-5 rounded-full border-2 border-pending" />
                      <span className="text-sm text-text-muted">Pending</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          <p className="mt-3 text-[13px] text-text-muted">
            {completedCount} of {totalCount} completed
          </p>

          {expanded && <HabitStatsPanel habitId={habit.ID} />}

          {/* Invitation Link Section */}
          <div className="mt-5 pt-4 border-t border-border/60">
            {pendingInvitations.length > 0 && (
              <div className="space-y-2 mb-3">
                {pendingInvitations.map((inv) => (
                  <div
                    key={inv.ID}
                    className="flex items-center justify-between rounded-xl bg-background/60 px-4 py-2.5"
                  >
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Link2 className="h-4 w-4" />
                      <span className="font-mono text-xs">
                        {inv.token.slice(0, 8)}...
                      </span>
                    </div>
                    <button
                      onClick={() => copyToken(inv.token)}
                      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-primary hover:bg-accent transition-colors"
                    >
                      {copiedToken === inv.token ? (
                        <>
                          <Check className="h-3 w-3" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy Link
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-3">
              {participants.length < 2 && (
                <button
                  onClick={handleCreateInvite}
                  disabled={createInvitation.isPending}
                  className="flex items-center gap-2 rounded-xl border border-dashed border-primary/30 px-4 py-2.5 text-sm font-medium text-primary hover:bg-accent/50 transition-colors disabled:opacity-50"
                >
                  <Link2 className="h-4 w-4" />
                  {createInvitation.isPending
                    ? "Creating..."
                    : "Create Invite Link"}
                </button>
              )}
              <button
                onClick={onOpenDetail}
                className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent/50 transition-colors"
              >
                <SettingsIcon className="h-4 w-4" />
                Manage Habit
              </button>
            </div>

            {createInvitation.error && (
              <p className="mt-2 text-sm text-destructive">
                {createInvitation.error.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {toggle.isError && (
        <div className="border-t border-destructive/20 bg-destructive/5 px-5 py-2.5 text-sm text-destructive rounded-b-3xl">
          {toggle.error.message}
        </div>
      )}
    </div>
  );
}
