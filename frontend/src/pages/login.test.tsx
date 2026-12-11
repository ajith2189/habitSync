import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginPage from "./login";
import { renderWithProviders } from "@/test/helpers";
import { server } from "@/test/mocks/server";
import { http, HttpResponse } from "msw";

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

    await waitFor(() =>
      expect(localStorage.getItem("habitsync_user")).toBe("bob"),
    );
  });

  it("trims and lowercases username", async () => {
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/username/i), "  BOB  ");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() =>
      expect(localStorage.getItem("habitsync_user")).toBe("bob"),
    );
  });

  it("clears error when user starts typing", async () => {
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(screen.getByText(/username is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/username/i), "a");
    expect(screen.queryByText(/username is required/i)).not.toBeInTheDocument();
  });

  it("creates the user profile on first sign-in", async () => {
    let created: Record<string, unknown> | null = null;
    server.use(
      http.get("/odata/v4/catalog/Users", () => HttpResponse.json({ value: [] })),
      http.post("/odata/v4/catalog/Users", async ({ request }) => {
        created = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(created);
      }),
    );
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/username/i), "newbie");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() =>
      expect(localStorage.getItem("habitsync_user")).toBe("newbie"),
    );
    expect(created).toEqual({ name: "Newbie", email: "newbie@example.com" });
  });

  it("rejects usernames with unsafe characters", async () => {
    renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/username/i), "o'brien");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(screen.getByText(/no spaces/i)).toBeInTheDocument();
    expect(localStorage.getItem("habitsync_user")).toBeNull();
  });
});
