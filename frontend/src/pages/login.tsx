import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { CalendarCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { authRequest, AuthError, type AuthAction } from "@/lib/api";

type Mode = "signin" | "signup" | "claim";

const MIN_PASSWORD = 8;

const COPY: Record<Mode, { button: string; hint: string }> = {
  signin: { button: "Sign in", hint: "New here?" },
  signup: { button: "Create account", hint: "Already have an account?" },
  claim: { button: "Set password", hint: "Back to" },
};

const ACTION: Record<Mode, AuthAction> = {
  signin: "login",
  signup: "register",
  claim: "set-password",
};

const inputClass =
  "block w-full rounded-2xl border border-input bg-card px-4 py-3 text-sm text-foreground shadow-sm placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors";

export default function LoginPage() {
  const { setUsername } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";
  const [mode, setMode] = useState<Mode>("signin");
  const [input, setInput] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const needsConfirm = mode !== "signin";

  const switchMode = (next: Mode) => {
    setMode(next);
    setPassword("");
    setConfirm("");
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const username = input.trim().toLowerCase();
    if (!username) {
      setError("Username is required");
      return;
    }
    if (!/^[a-z0-9][a-z0-9._-]{1,29}$/.test(username)) {
      setError(
        "Use 2-30 letters, numbers, dots, dashes or underscores (no spaces).",
      );
      return;
    }
    if (!password) {
      setError("Password is required");
      return;
    }
    if (needsConfirm && password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters for your password.`);
      return;
    }
    if (needsConfirm && password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const session = await authRequest(ACTION[mode], username, password);
      setUsername(session.username, session.token);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof AuthError && err.code === "NEEDS_PASSWORD") {
        // An account made before passwords existed: let its owner claim it.
        setMode("claim");
        setPassword("");
        setConfirm("");
        setError("");
      } else if (err instanceof AuthError) {
        setError(err.message);
      } else {
        setError("Could not sign in. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div
        className="w-full max-w-sm space-y-8"
        style={{ animation: "fade-in 0.4s ease-out" }}
      >
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary">
            <CalendarCheck className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Habit<span className="text-primary">Sync</span>
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Share. Track. Stay Accountable.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {mode === "claim" && (
            <p className="rounded-2xl bg-primary/10 px-4 py-3 text-sm text-foreground">
              Welcome back. Accounts now use a password. Choose one for{" "}
              <strong>{input.trim().toLowerCase()}</strong> to keep your habits.
            </p>
          )}
          <div>
            <label
              htmlFor="username"
              className="mb-2 block text-sm font-medium text-foreground"
            >
              Username
            </label>
            <input
              id="username"
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setError("");
              }}
              placeholder="e.g. bob"
              autoFocus
              autoComplete="username"
              autoCapitalize="none"
              readOnly={mode === "claim"}
              className={inputClass}
            />
          </div>
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-foreground"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              placeholder={needsConfirm ? "At least 8 characters" : undefined}
              autoComplete={needsConfirm ? "new-password" : "current-password"}
              className={inputClass}
            />
          </div>
          {needsConfirm && (
            <div>
              <label
                htmlFor="confirm"
                className="mb-2 block text-sm font-medium text-foreground"
              >
                Confirm password
              </label>
              <input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  setError("");
                }}
                autoComplete="new-password"
                className={inputClass}
              />
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all disabled:opacity-60 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:ring-offset-2"
          >
            {COPY[mode].button}
          </button>
          {mode !== "claim" && (
            <p className="text-center text-sm text-text-muted">
              {COPY[mode].hint}{" "}
              <button
                type="button"
                onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
                className="font-semibold text-primary hover:underline"
              >
                {mode === "signin" ? "Create an account" : "Sign in"}
              </button>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
