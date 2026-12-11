import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Routes, Route, Navigate } from "react-router";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import { loginAs } from "@/test/helpers";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { username } = useAuth();
  if (!username) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { username } = useAuth();
  return (
    <Routes>
      <Route
        path="/login"
        element={username ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function renderApp(initialEntries: string[] = ["/"]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={initialEntries}>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

describe("App routing", () => {
  it("redirects unauthenticated users to /login", () => {
    renderApp(["/"]);
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
  });

  it("shows dashboard for authenticated users", async () => {
    loginAs("bob");
    renderApp(["/"]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /your shared habits/i })).toBeInTheDocument();
    });
  });

  it("redirects authenticated users away from /login", async () => {
    loginAs("bob");
    renderApp(["/login"]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /your shared habits/i })).toBeInTheDocument();
    });
  });
});
