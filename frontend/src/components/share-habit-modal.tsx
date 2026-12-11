import { useState } from "react";
import { Check, Copy, Link2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCreateInvitation, useHabitInvitations } from "@/hooks/use-habits";
import { getHabitIcon } from "@/lib/icons";
import type { Habit } from "@/types/odata";

interface ShareHabitModalProps {
  habits: Habit[];
  onClose: () => void;
}

export default function ShareHabitModal({
  habits,
  onClose,
}: ShareHabitModalProps) {
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(
    habits.length === 1 ? habits[0].ID : null,
  );
  const selectedHabit = habits.find((h) => h.ID === selectedHabitId);
  const createInvitation = useCreateInvitation();
  const { data: invitations } = useHabitInvitations(selectedHabitId ?? undefined);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const pendingInvitations =
    invitations?.filter((i) => i.status === "PENDING") ?? [];

  const handleCreateInvite = async () => {
    if (!selectedHabitId) return;
    await createInvitation.mutateAsync(selectedHabitId);
  };

  const copyToken = async (token: string) => {
    const url = `${window.location.origin}/invite/${token}`;
    await navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/15 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="mx-4 w-full max-w-md rounded-3xl bg-card p-6 shadow-xl"
        style={{ animation: "scale-in 0.2s ease-out" }}
      >
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-semibold text-foreground">
            Share a Habit
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted hover:bg-accent hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm text-muted-foreground mb-6">
          Build consistency together. Invite someone to track this habit with
          you.
        </p>

        {!selectedHabitId ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground mb-3">
              Select a habit to share
            </p>
            {habits.map((habit) => {
              const Icon = getHabitIcon(habit.name);
              return (
                <button
                  key={habit.ID}
                  onClick={() => setSelectedHabitId(habit.ID)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-border/60 px-4 py-3 text-left transition-all hover:border-primary/40 hover:bg-accent/50"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {habit.name}
                    </p>
                    {habit.description && (
                      <p className="text-xs text-text-muted truncate max-w-[250px]">
                        {habit.description}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div>
            {selectedHabit && (
              <div className="flex items-center gap-3 rounded-2xl bg-secondary/60 px-4 py-3 mb-5">
                {(() => {
                  const Icon = getHabitIcon(selectedHabit.name);
                  return (
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                  );
                })()}
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">
                    {selectedHabit.name}
                  </p>
                </div>
                {habits.length > 1 && (
                  <button
                    onClick={() => setSelectedHabitId(null)}
                    className="text-xs text-primary hover:underline"
                  >
                    Change
                  </button>
                )}
              </div>
            )}

            {pendingInvitations.length > 0 && (
              <div className="space-y-2 mb-4">
                <p className="text-sm font-medium text-foreground mb-2">
                  Active invitation links
                </p>
                {pendingInvitations.map((inv) => (
                  <div
                    key={inv.ID}
                    className="flex items-center justify-between rounded-xl bg-background px-4 py-3"
                  >
                    <div className="flex items-center gap-2">
                      <Link2 className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs font-mono text-muted-foreground">
                        ...{inv.token.slice(-8)}
                      </span>
                    </div>
                    <button
                      onClick={() => copyToken(inv.token)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                        copiedToken === inv.token
                          ? "text-success"
                          : "text-primary hover:bg-accent",
                      )}
                    >
                      {copiedToken === inv.token ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Link
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={handleCreateInvite}
              disabled={createInvitation.isPending}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-all hover:bg-primary/90 disabled:opacity-50"
            >
              <Link2 className="h-4 w-4" />
              {createInvitation.isPending
                ? "Creating link..."
                : "Generate Invitation Link"}
            </button>

            {createInvitation.error && (
              <p className="mt-3 text-sm text-destructive text-center">
                {createInvitation.error.message}
              </p>
            )}

            <p className="mt-4 text-xs text-text-muted text-center leading-relaxed">
              Each habit has its own independent invitation link.
              <br />
              Sharing one habit does not share your other habits.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
