import { useState } from "react";
import { useNavigate } from "react-router";
import { CalendarCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const { setUsername } = useAuth();
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim().toLowerCase();
    if (!trimmed) {
      setError("Username is required");
      return;
    }
    setUsername(trimmed);
    navigate("/");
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

        <form onSubmit={handleSubmit} className="space-y-5">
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
              className="block w-full rounded-2xl border border-input bg-card px-4 py-3 text-sm text-foreground shadow-sm placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors"
            />
            {error && (
              <p className="mt-2 text-sm text-destructive">{error}</p>
            )}
          </div>
          <button
            type="submit"
            className="w-full rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:ring-offset-2"
          >
            Sign in
          </button>
          <p className="text-center text-xs text-text-muted">
            Development mode — no password required
          </p>
        </form>
      </div>
    </div>
  );
}
