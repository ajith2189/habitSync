import { useState } from "react";
import {
  Archive,
  Check,
  Copy,
  Link2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  useCreateInvitation,
  useCurrentUser,
  useDeleteHabit,
  useHabitInvitations,
  useHabitMembers,
  usePartnerCompletions,
  useRemoveMember,
  useUpdateHabit,
  useUsers,
} from "@/hooks/use-habits";
import { cn } from "@/lib/utils";
import Avatar from "./avatar";
import type { Habit, HabitMember } from "@/types/odata";

export default function HabitDetailDialog({
  habit,
  onClose,
}: {
  habit: Habit;
  onClose: () => void;
}) {
  const { data: currentUser } = useCurrentUser();
  const { data: members } = useHabitMembers(habit.ID);
  const { data: invitations } = useHabitInvitations(habit.ID);
  const { data: todayCompletions } = usePartnerCompletions(habit.ID);
  const { data: users } = useUsers();
  const updateHabit = useUpdateHabit();
  const deleteHabit = useDeleteHabit();
  const createInvitation = useCreateInvitation();
  const removeMember = useRemoveMember();

  const isOwner = currentUser?.ID === habit.owner_ID;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(habit.name);
  const [description, setDescription] = useState(habit.description ?? "");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmMemberId, setConfirmMemberId] = useState<string | null>(null);

  const userMap = new Map(users?.map((u) => [u.ID, u]) ?? []);
  const completedUserIds = new Set(
    todayCompletions?.map((c) => c.user_ID) ?? [],
  );
  const pendingInvitations =
    invitations?.filter((i) => i.status === "PENDING") ?? [];

  const handleSave = async () => {
    await updateHabit.mutateAsync({
      id: habit.ID,
      data: {
        name: name.trim(),
        description: description.trim() || undefined,
      },
    });
    setEditing(false);
  };

  const handleArchive = async () => {
    await updateHabit.mutateAsync({
      id: habit.ID,
      data: { archived: true },
    });
    onClose();
  };

  const handleDelete = async () => {
    await deleteHabit.mutateAsync(habit.ID);
    onClose();
  };

  const handleCreateInvitation = async () => {
    await createInvitation.mutateAsync(habit.ID);
  };

  const copyToken = async (token: string) => {
    const url = `${window.location.origin}/invite/${token}`;
    await navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const canRemove = (m: HabitMember) =>
    m.user_ID !== habit.owner_ID &&
    (isOwner || m.user_ID === currentUser?.ID);

  const handleRemoveMember = (m: HabitMember) => {
    removeMember.mutate(m.ID, {
      onSuccess: () => {
        setConfirmMemberId(null);
        if (m.user_ID === currentUser?.ID) onClose();
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/15 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="mx-4 max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl bg-card p-6 shadow-xl"
        style={{ animation: "scale-in 0.2s ease-out" }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            Manage Habit
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted hover:bg-accent hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {editing ? (
          <div className="space-y-3">
            <input
              maxLength={200}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="block w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <textarea
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Description (optional)"
              className="block w-full resize-none rounded-2xl border border-input bg-background px-4 py-3 text-sm text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEditing(false)}
                className="rounded-xl px-4 py-2 text-sm text-muted-foreground hover:bg-accent"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={updateHabit.isPending || !name.trim()}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
              >
                {updateHabit.isPending ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        ) : (
          <div
            className={cn(
              "rounded-2xl p-4",
              isOwner && "cursor-pointer hover:bg-accent/50 transition-colors",
            )}
            onClick={() => isOwner && setEditing(true)}
          >
            <h3 className="font-semibold text-foreground">{habit.name}</h3>
            {habit.description && (
              <p className="mt-1 text-sm text-muted-foreground">
                {habit.description}
              </p>
            )}
            {isOwner && (
              <p className="mt-1.5 text-xs text-text-muted">Click to edit</p>
            )}
          </div>
        )}

        {/* Members */}
        <div className="mt-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
            <Users className="h-4 w-4 text-muted-foreground" />
            Members
          </div>
          <div className="space-y-2">
            {members?.map((m) => {
              const user = userMap.get(m.user_ID);
              const doneToday = completedUserIds.has(m.user_ID);
              const action = m.user_ID === currentUser?.ID ? "Leave" : "Remove";
              return (
                <div
                  key={m.ID}
                  className="flex items-center justify-between rounded-xl bg-background/60 px-4 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar name={user?.name ?? "?"} size="sm" />
                    <span className="text-sm font-medium text-foreground">
                      {user?.name ?? "Unknown"}
                    </span>
                    {m.user_ID === habit.owner_ID && (
                      <span className="rounded-md bg-accent px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        Owner
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {canRemove(m) &&
                      (confirmMemberId === m.ID ? (
                        <span className="flex items-center gap-2">
                          <button
                            onClick={() => handleRemoveMember(m)}
                            disabled={removeMember.isPending}
                            aria-label={`Confirm ${action} ${user?.name ?? "member"}`}
                            className="rounded-lg bg-destructive px-2.5 py-1 text-xs font-semibold text-white hover:bg-destructive/90 disabled:opacity-50"
                          >
                            {removeMember.isPending ? "..." : "Confirm"}
                          </button>
                          <button
                            onClick={() => setConfirmMemberId(null)}
                            className="text-xs text-text-muted hover:text-foreground"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          onClick={() => setConfirmMemberId(m.ID)}
                          aria-label={`${action} ${user?.name ?? "member"}`}
                          className="text-xs font-medium text-destructive hover:underline"
                        >
                          {action}
                        </button>
                      ))}
                    <div className="flex items-center gap-1.5">
                      {doneToday ? (
                        <span className="flex items-center gap-1 text-xs font-medium text-success">
                          <Check className="h-3 w-3" strokeWidth={3} />
                          Done
                        </span>
                      ) : (
                        <span className="text-xs text-text-muted">Pending</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {(!members || members.length === 0) && (
              <p className="text-sm text-text-muted">No members yet</p>
            )}
          </div>
        </div>

        {/* Invitations (owner only) */}
        {isOwner && (
          <div className="mt-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Link2 className="h-4 w-4 text-muted-foreground" />
              Invitations
            </div>

            {pendingInvitations.length > 0 && (
              <div className="mb-3 space-y-2">
                {pendingInvitations.map((inv) => (
                  <div
                    key={inv.ID}
                    className="flex items-center justify-between rounded-xl bg-background/60 px-4 py-2.5"
                  >
                    <span className="truncate text-xs font-mono text-muted-foreground">
                      {inv.token.slice(0, 8)}...
                    </span>
                    <button
                      onClick={() => copyToken(inv.token)}
                      className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-accent transition-colors"
                    >
                      {copiedToken === inv.token ? (
                        <>
                          <Check className="h-3 w-3" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy link
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {members && members.length < 2 && (
              <button
                onClick={handleCreateInvitation}
                disabled={createInvitation.isPending}
                className="flex items-center gap-2 rounded-xl border border-dashed border-primary/30 px-4 py-2.5 text-sm font-medium text-primary hover:bg-accent/50 transition-colors disabled:opacity-50"
              >
                <Link2 className="h-3.5 w-3.5" />
                {createInvitation.isPending
                  ? "Creating..."
                  : "Create invite link"}
              </button>
            )}
            {members && members.length >= 2 && pendingInvitations.length === 0 && (
              <p className="text-xs text-text-muted">
                This habit has the maximum 2 members
              </p>
            )}

            {createInvitation.error && (
              <p className="mt-2 text-sm text-destructive">
                {createInvitation.error.message}
              </p>
            )}
          </div>
        )}

        {/* Actions (owner only) */}
        {isOwner && (
          <div className="mt-6 flex gap-3 border-t border-border pt-5">
            <button
              onClick={handleArchive}
              disabled={updateHabit.isPending}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent transition-colors disabled:opacity-50"
            >
              <Archive className="h-4 w-4" />
              Archive
            </button>
            {confirmDelete ? (
              <button
                onClick={handleDelete}
                disabled={deleteHabit.isPending}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-destructive px-3 py-2.5 text-sm font-semibold text-white hover:bg-destructive/90 disabled:opacity-50"
              >
                {deleteHabit.isPending ? "Deleting..." : "Confirm Delete"}
              </button>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-destructive/30 px-3 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/5 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            )}
          </div>
        )}

        {(updateHabit.error || deleteHabit.error || removeMember.error) && (
          <p className="mt-3 text-sm text-destructive">
            {(updateHabit.error || deleteHabit.error || removeMember.error)?.message}
          </p>
        )}
      </div>
    </div>
  );
}
