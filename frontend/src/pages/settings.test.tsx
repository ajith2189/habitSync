import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SettingsPage from "./settings";
import { renderWithProviders, loginAs } from "@/test/helpers";
import { server } from "@/test/mocks/server";
import { http, HttpResponse } from "msw";

function signInWithToken() {
  loginAs("bob");
  localStorage.setItem("habitsync_token", "old-token");
}

describe("SettingsPage", () => {
  it("shows the profile and toggles dark mode", async () => {
    loginAs("bob");
    renderWithProviders(<SettingsPage />);
    const user = userEvent.setup();

    expect(await screen.findByText(/username: bob/i)).toBeInTheDocument();
    const toggle = screen.getByRole("switch");
    const before = toggle.getAttribute("aria-checked");
    await user.click(toggle);
    expect(toggle.getAttribute("aria-checked")).not.toBe(before);
    expect(document.documentElement.classList.contains("dark")).toBe(before === "false");
  });

  it("hides the password form without a real session", () => {
    loginAs("bob");
    renderWithProviders(<SettingsPage />);
    expect(screen.queryByLabelText(/current password/i)).not.toBeInTheDocument();
  });

  it("changes the password and stores the new token", async () => {
    let sent: unknown = null;
    server.use(
      http.post("/auth/change-password", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ token: "new-token", username: "bob", name: "Bob" });
      }),
    );
    signInWithToken();
    renderWithProviders(<SettingsPage />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^current password$/i), "old-password1");
    await user.type(screen.getByLabelText(/^new password$/i), "new-password1");
    await user.type(screen.getByLabelText(/confirm new password/i), "new-password1");
    await user.click(screen.getByRole("button", { name: /change password/i }));

    expect(await screen.findByText(/password changed/i)).toBeInTheDocument();
    expect(sent).toEqual({ currentPassword: "old-password1", newPassword: "new-password1" });
    expect(localStorage.getItem("habitsync_token")).toBe("new-token");
  });

  it("shows the server error for a wrong current password", async () => {
    server.use(
      http.post("/auth/change-password", () =>
        HttpResponse.json({ error: "Your current password is wrong." }, { status: 403 }),
      ),
    );
    signInWithToken();
    renderWithProviders(<SettingsPage />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^current password$/i), "wrong-password");
    await user.type(screen.getByLabelText(/^new password$/i), "new-password1");
    await user.type(screen.getByLabelText(/confirm new password/i), "new-password1");
    await user.click(screen.getByRole("button", { name: /change password/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/current password is wrong/i);
    expect(localStorage.getItem("habitsync_token")).toBe("old-token");
  });

  it("validates the new password before sending", async () => {
    signInWithToken();
    renderWithProviders(<SettingsPage />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^current password$/i), "old-password1");
    await user.type(screen.getByLabelText(/^new password$/i), "short");
    await user.type(screen.getByLabelText(/confirm new password/i), "short");
    await user.click(screen.getByRole("button", { name: /change password/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 8/i);
  });

  it("signs out", async () => {
    loginAs("bob");
    renderWithProviders(<SettingsPage />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /sign out/i }));
    await waitFor(() => expect(localStorage.getItem("habitsync_user")).toBeNull());
  });
});
