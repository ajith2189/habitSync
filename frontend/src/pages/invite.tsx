import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { CalendarCheck, CheckCircle2, XCircle } from "lucide-react";
import { useAcceptInvitation } from "@/hooks/use-habits";

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const accept = useAcceptInvitation();
  const [accepted, setAccepted] = useState(false);

  const handleAccept = async () => {
    if (!token) return;
    await accept.mutateAsync(token);
    setAccepted(true);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div
        className="w-full max-w-sm space-y-6 text-center"
        style={{ animation: "fade-in 0.4s ease-out" }}
      >
        <div>
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary">
            <CalendarCheck className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Habit<span className="text-primary">Sync</span>
          </h1>
        </div>

        {accepted ? (
          <div className="space-y-5">
            <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
            <div>
              <p className="text-lg font-semibold text-foreground">
                You're in!
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Invitation accepted. You've joined the habit.
              </p>
            </div>
            <button
              onClick={() => navigate("/")}
              className="w-full rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary/90 transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        ) : accept.isError ? (
          <div className="space-y-5">
            <XCircle className="mx-auto h-14 w-14 text-destructive" />
            <div>
              <p className="text-lg font-semibold text-foreground">
                Something went wrong
              </p>
              <p className="mt-1 text-sm text-destructive">
                {accept.error.message}
              </p>
            </div>
            <button
              onClick={() => navigate("/")}
              className="w-full rounded-2xl border border-border px-4 py-3 text-sm font-medium text-foreground hover:bg-accent transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <p className="text-sm text-muted-foreground leading-relaxed">
              You've been invited to join a habit.
              <br />
              Accept to start tracking together.
            </p>
            <button
              onClick={handleAccept}
              disabled={accept.isPending}
              className="w-full rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {accept.isPending ? "Accepting..." : "Accept Invitation"}
            </button>
            <button
              onClick={() => navigate("/")}
              className="w-full rounded-2xl border border-border px-4 py-3 text-sm text-muted-foreground hover:bg-accent transition-colors"
            >
              Decline
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
