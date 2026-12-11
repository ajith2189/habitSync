import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme";
import InvitePage from "./invite";
import { loginAs } from "@/test/helpers";

function renderInvite(token: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={[`/invite/${token}`]}>
            <Routes>
              <Route path="/invite/:token" element={<InvitePage />} />
              <Route path="/" element={<div>Dashboard</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

describe("InvitePage", () => {
  it("renders invitation acceptance UI", () => {
    loginAs("bob");
    renderInvite("test-token-123");

    expect(screen.getByRole("heading", { name: /habitsync/i })).toBeInTheDocument();
    expect(screen.getByText(/invited to join a habit/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /accept invitation/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /decline/i })).toBeInTheDocument();
  });

  it("shows success message after accepting", async () => {
    loginAs("bob");
    renderInvite("test-token-123");
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: /accept invitation/i }),
    );

    await waitFor(() => {
      expect(screen.getByText(/invitation accepted/i)).toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: /go to dashboard/i }),
    ).toBeInTheDocument();
  });

  it("navigates to dashboard on decline", async () => {
    loginAs("bob");
    renderInvite("test-token-123");
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /decline/i }));

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });
});
