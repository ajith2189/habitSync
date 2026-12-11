import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { useRevokeInvitation } from "@/hooks/use-habits";
import { getInvitationExpiry } from "@/lib/invitations";
import type { Invitation } from "@/types/odata";

export default function InvitationList({
  invitations,
}: {
  invitations: Invitation[];
}) {
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const revoke = useRevokeInvitation();

  if (invitations.length === 0) return null;

  const copyLink = async (token: string) => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/invite/${token}`,
      );
      setCopyFailed(false);
      setCopiedToken(token);
      setTimeout(() => setCopiedToken(null), 2000);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <div className="space-y-2">
      {invitations.map((inv) => {
        const { expired, daysLeft } = getInvitationExpiry(inv.createdAt);
        return (
          <div
            key={inv.ID}
            className="flex items-center justify-between gap-2 rounded-xl bg-background/60 px-4 py-2.5"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate font-mono text-xs">
                  {inv.token.slice(0, 8)}...
                </span>
              </div>
              <p className={expired ? "text-xs text-destructive" : "text-xs text-text-muted"}>
                {expired
                  ? "Expired"
                  : `Expires in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                onClick={() => copyLink(inv.token)}
                disabled={expired}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-accent transition-colors disabled:opacity-40"
              >
                {copiedToken === inv.token ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    Copy link
                  </>
                )}
              </button>
              <button
                onClick={() => revoke.mutate(inv.ID)}
                disabled={revoke.isPending}
                aria-label={`Revoke invitation ${inv.token.slice(0, 8)}`}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/5 transition-colors disabled:opacity-50"
              >
                Revoke
              </button>
            </div>
          </div>
        );
      })}
      {copyFailed && (
        <p className="text-xs text-destructive">
          Could not copy automatically. Select the link and copy it manually.
        </p>
      )}
      {revoke.error && (
        <p className="text-xs text-destructive">{revoke.error.message}</p>
      )}
    </div>
  );
}
