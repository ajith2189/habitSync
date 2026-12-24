import { useState } from "react";
import { LogOut, Moon, Sun } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import AppShell from "@/components/app-shell";
import Avatar from "@/components/avatar";
import { useCurrentUser } from "@/hooks/use-habits";
import { AuthError, changePassword } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme";

const MIN_PASSWORD = 8;

const inputClass =
  "block w-full rounded-2xl border border-input bg-card px-4 py-3 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-card p-6 ring-1 ring-border">
      <h2 className="mb-4 text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function PasswordForm() {
  const { username, token, setUsername } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < MIN_PASSWORD) {
      return setMessage({ ok: false, text: `Use at least ${MIN_PASSWORD} characters.` });
    }
    if (next !== confirm) {
      return setMessage({ ok: false, text: "The two new passwords do not match." });
    }
    setBusy(true);
    try {
      const session = await changePassword(token, current, next);
      setUsername(session.username || username, session.token);
      setCurrent("");
      setNext("");
      setConfirm("");
      setMessage({ ok: true, text: "Password changed." });
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof AuthError ? err.message : "Could not change the password.",
      });
    } finally {
      setBusy(false);
    }
  };

  const field = (id: string, label: string, value: string, set: (v: string) => void, auto: string) => (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-foreground">
        {label}
      </label>
      <input
        id={id}
        type="password"
        value={value}
        autoComplete={auto}
        onChange={(e) => {
          set(e.target.value);
          setMessage(null);
        }}
        className={inputClass}
      />
    </div>
  );

  return (
    <form onSubmit={submit} className="max-w-sm space-y-4" noValidate>
      {field("current-password", "Current password", current, setCurrent, "current-password")}
      {field("new-password", "New password", next, setNext, "new-password")}
      {field("confirm-new-password", "Confirm new password", confirm, setConfirm, "new-password")}
      {message && (
        <p role="alert" className={`text-sm ${message.ok ? "text-success" : "text-destructive"}`}>
          {message.text}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || !current}
        className="rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
      >
        Change password
      </button>
    </form>
  );
}

export default function SettingsPage() {
  const { username, token, setUsername } = useAuth();
  const { data: user } = useCurrentUser();
  const { theme, toggle } = useTheme();
  const queryClient = useQueryClient();

  const signOut = () => {
    queryClient.clear();
    setUsername("");
  };

  return (
    <AppShell active="settings" title="Settings" subtitle="Your account and how HabitSync looks.">
      <div className="max-w-2xl space-y-6">
        <Card title="Profile">
          <div className="flex items-center gap-4">
            <Avatar name={user?.name ?? username} size="lg" />
            <div>
              <p className="font-semibold text-foreground">{user?.name ?? username}</p>
              <p className="text-sm text-muted-foreground">
                Username: {username}
              </p>
            </div>
          </div>
        </Card>

        <Card title="Appearance">
          <button
            type="button"
            onClick={toggle}
            role="switch"
            aria-checked={theme === "dark"}
            className="flex items-center gap-3 rounded-2xl bg-secondary px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            Dark mode is {theme === "dark" ? "on" : "off"}
          </button>
        </Card>

        {token && (
          <Card title="Password">
            <PasswordForm />
          </Card>
        )}

        <Card title="Session">
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-destructive ring-1 ring-destructive/30 transition-colors hover:bg-destructive/5"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </Card>
      </div>
    </AppShell>
  );
}
