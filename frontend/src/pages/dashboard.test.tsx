import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DashboardPage from "./dashboard";
import { renderWithProviders, loginAs } from "@/test/helpers";

describe("DashboardPage", () => {
  it("shows section heading", () => {
    loginAs("bob");
    renderWithProviders(<DashboardPage />);

    expect(screen.getByRole("heading", { name: /your shared habits/i })).toBeInTheDocument();
  });

  it("renders habit cards after data loads", async () => {
    loginAs("bob");
    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Morning Run")).toBeInTheDocument();
    });
    expect(screen.getByText("Read Books")).toBeInTheDocument();
    expect(screen.queryByText("Old Habit")).not.toBeInTheDocument();
  });

  it("shows greeting with username", async () => {
    loginAs("bob");
    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/bob/i);
    });
  });

  it("has floating add habit button", async () => {
    loginAs("bob");
    renderWithProviders(<DashboardPage />);

    expect(screen.getByRole("button", { name: /add new habit/i })).toBeInTheDocument();
  });

  it("opens create dialog when add button is clicked", async () => {
    loginAs("bob");
    renderWithProviders(<DashboardPage />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /add new habit/i }));

    expect(screen.getByRole("heading", { name: /create new habit/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/habit name/i)).toBeInTheDocument();
  });

  it("has sidebar with dashboard nav", () => {
    loginAs("bob");
    renderWithProviders(<DashboardPage />);

    const dashButtons = screen.getAllByRole("button", { name: /^dashboard$/i });
    expect(dashButtons.length).toBeGreaterThanOrEqual(1);
  });

  it("shows overall progress section", async () => {
    loginAs("bob");
    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Overall Progress")).toBeInTheDocument();
    });
  });

  it("renders expand buttons for habit cards", async () => {
    loginAs("bob");
    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Morning Run")).toBeInTheDocument();
    });

    const expandButtons = screen.getAllByRole("button", {
      name: /expand/i,
    });
    expect(expandButtons.length).toBeGreaterThanOrEqual(2);
  });
});
