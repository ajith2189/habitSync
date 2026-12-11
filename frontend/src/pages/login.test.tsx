import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginPage from "./login";
import { renderWithProviders } from "@/test/helpers";

describe("LoginPage", () => {
  it("renders login form", () => {
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });

    expect(screen.getByRole("heading", { name: /habitsync/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByText(/development mode/i)).toBeInTheDocument();
  });

  it("shows error when submitting empty username", async () => {
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(screen.getByText(/username is required/i)).toBeInTheDocument();
  });

  it("stores username in localStorage on submit", async () => {
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/username/i), "bob");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(localStorage.getItem("habitsync_user")).toBe("bob");
  });

  it("trims and lowercases username", async () => {
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/username/i), "  BOB  ");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(localStorage.getItem("habitsync_user")).toBe("bob");
  });

  it("clears error when user starts typing", async () => {
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(screen.getByText(/username is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/username/i), "a");
    expect(screen.queryByText(/username is required/i)).not.toBeInTheDocument();
  });
});
