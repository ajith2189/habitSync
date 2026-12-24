import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginPage from "./login";
import { renderWithProviders } from "@/test/helpers";
import { server } from "@/test/mocks/server";
import { http, HttpResponse } from "msw";

const session = (username: string) => ({
  token: `token-${username}`,
  username,
  name: username,
});

function renderLogin() {
  renderWithProviders(<LoginPage />, { initialEntries: ["/login"] });
  return userEvent.setup();
}

describe("LoginPage", () => {
  it("renders the sign-in form", () => {
    renderLogin();
    expect(screen.getByText("HabitSync")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: /build the habit/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^sign in$/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/confirm password/i)).not.toBeInTheDocument();
  });

  it("requires a username and a password", async () => {
    const user = renderLogin();
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(screen.getByText(/username is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/username/i), "bob");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
  });

  it("rejects usernames with unsafe characters", async () => {
    const user = renderLogin();
    await user.type(screen.getByLabelText(/username/i), "o'brien");
    await user.type(screen.getByLabelText(/^password$/i), "password123");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(screen.getByText(/no spaces/i)).toBeInTheDocument();
    expect(localStorage.getItem("habitsync_user")).toBeNull();
  });

  it("signs in, trimming and lowercasing the username, and stores the token", async () => {
    let sent: unknown = null;
    server.use(
      http.post("/auth/login", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(session("bob"));
      }),
    );
    const user = renderLogin();
    await user.type(screen.getByLabelText(/username/i), "  BOB  ");
    await user.type(screen.getByLabelText(/^password$/i), "password123");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => expect(localStorage.getItem("habitsync_user")).toBe("bob"));
    expect(localStorage.getItem("habitsync_token")).toBe("token-bob");
    expect(sent).toEqual({ username: "bob", password: "password123" });
  });

  it("shows the server's message for a wrong password", async () => {
    server.use(
      http.post("/auth/login", () =>
        HttpResponse.json({ error: "Wrong username or password." }, { status: 401 }),
      ),
    );
    const user = renderLogin();
    await user.type(screen.getByLabelText(/username/i), "bob");
    await user.type(screen.getByLabelText(/^password$/i), "wrong-password");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/wrong username or password/i);
    expect(localStorage.getItem("habitsync_token")).toBeNull();
  });

  it("creates an account after checking both passwords match", async () => {
    server.use(
      http.post("/auth/register", () => HttpResponse.json(session("newbie"), { status: 201 })),
    );
    const user = renderLogin();
    await user.click(screen.getByRole("button", { name: /create an account/i }));
    await user.type(screen.getByLabelText(/username/i), "newbie");
    await user.type(screen.getByLabelText(/^password$/i), "password123");
    await user.type(screen.getByLabelText(/confirm password/i), "different123");
    await user.click(screen.getByRole("button", { name: /create account/i }));
    expect(screen.getByText(/do not match/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/confirm password/i));
    await user.type(screen.getByLabelText(/confirm password/i), "password123");
    await user.click(screen.getByRole("button", { name: /create account/i }));
    await waitFor(() => expect(localStorage.getItem("habitsync_user")).toBe("newbie"));
  });

  it("rejects a short password when creating an account", async () => {
    const user = renderLogin();
    await user.click(screen.getByRole("button", { name: /create an account/i }));
    await user.type(screen.getByLabelText(/username/i), "newbie");
    await user.type(screen.getByLabelText(/^password$/i), "short");
    await user.type(screen.getByLabelText(/confirm password/i), "short");
    await user.click(screen.getByRole("button", { name: /create account/i }));
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
  });

  it("lets an existing account without a password choose one", async () => {
    server.use(
      http.post("/auth/login", () =>
        HttpResponse.json({ error: "Choose a password", code: "NEEDS_PASSWORD" }, { status: 409 }),
      ),
      http.post("/auth/set-password", () => HttpResponse.json(session("bob"))),
    );
    const user = renderLogin();
    await user.type(screen.getByLabelText(/username/i), "bob");
    await user.type(screen.getByLabelText(/^password$/i), "anything-1");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByText(/accounts now use a password/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^password$/i), "my-new-password");
    await user.type(screen.getByLabelText(/confirm password/i), "my-new-password");
    await user.click(screen.getByRole("button", { name: /set password/i }));
    await waitFor(() => expect(localStorage.getItem("habitsync_token")).toBe("token-bob"));
  });

  it("clears the error when the user starts typing", async () => {
    const user = renderLogin();
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(screen.getByText(/username is required/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/username/i), "a");
    expect(screen.queryByText(/username is required/i)).not.toBeInTheDocument();
  });
});
