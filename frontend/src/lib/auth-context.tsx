import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { createApi, type Api } from "./api";

interface AuthState {
  username: string;
  token: string;
  api: Api;
  setUsername: (username: string, token?: string) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState(() => {
    return localStorage.getItem("habitsync_user") ?? "";
  });

  const [token, setToken] = useState(
    () => localStorage.getItem("habitsync_token") ?? "",
  );

  // Passing no name signs out. The token is optional so mock-auth development
  // and tests can still sign in with a username alone.
  const handleSetUsername = useCallback((name: string, newToken = "") => {
    setUsername(name);
    setToken(newToken);
    if (name) {
      localStorage.setItem("habitsync_user", name);
    } else {
      localStorage.removeItem("habitsync_user");
    }
    if (name && newToken) {
      localStorage.setItem("habitsync_token", newToken);
    } else {
      localStorage.removeItem("habitsync_token");
    }
  }, []);

  // An expired or revoked session sends the user back to the login page.
  const api = createApi(username, token || undefined, () =>
    handleSetUsername(""),
  );

  return (
    <AuthContext value={{ username, token, api, setUsername: handleSetUsername }}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
