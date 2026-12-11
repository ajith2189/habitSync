import { createContext, useContext, useState, type ReactNode } from "react";
import { createApi, type Api } from "./api";

interface AuthState {
  username: string;
  api: Api;
  setUsername: (username: string) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState(() => {
    return localStorage.getItem("habitsync_user") ?? "";
  });

  const handleSetUsername = (name: string) => {
    setUsername(name);
    if (name) {
      localStorage.setItem("habitsync_user", name);
    } else {
      localStorage.removeItem("habitsync_user");
    }
  };

  const api = createApi(username);

  return (
    <AuthContext value={{ username, api, setUsername: handleSetUsername }}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
