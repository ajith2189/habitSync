import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import ArchivedHabits from "./archived-habits";
import { renderWithProviders, loginAs } from "@/test/helpers";
import { server } from "@/test/mocks/server";
import type { Habit } from "@/types/odata";

const API = "/odata/v4/catalog";

const archived: Habit = {
  ID: "habit-old",
  name: "Old Habit",
  description: null,
  archived: true,
  owner_ID: "user-bob-id",
  targetDays: 21,
};

describe("ArchivedHabits", () => {
  it("renders nothing when there are no archived habits", () => {
    loginAs("bob");
    const { container } = renderWithProviders(
      <ArchivedHabits habits={[]} currentUserId="user-bob-id" />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("is collapsed by default and shows the count", async () => {
    loginAs("bob");
    renderWithProviders(
      <ArchivedHabits habits={[archived]} currentUserId="user-bob-id" />,
    );

    const toggle = screen.getByRole("button", { name: /archived habits \(1\)/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Old Habit")).toBeNull();
  });

  it("shows how many days you completed when expanded", async () => {
    server.use(
      http.get(`${API}/Completions`, () =>
        HttpResponse.json({
          value: [
            { ID: "1", habit_ID: "habit-old", user_ID: "user-bob-id", date: "2026-11-01" },
            { ID: "2", habit_ID: "habit-old", user_ID: "user-bob-id", date: "2026-11-02" },
            { ID: "3", habit_ID: "habit-old", user_ID: "user-alice-id", date: "2026-11-02" },
          ],
        }),
      ),
    );
    loginAs("bob");
    renderWithProviders(
      <ArchivedHabits habits={[archived]} currentUserId="user-bob-id" />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /archived habits/i }));

    expect(screen.getByText("Old Habit")).toBeInTheDocument();
    expect(await screen.findByText("You completed 2 of 21 days")).toBeInTheDocument();
  });

  it("lets the owner restore a habit", async () => {
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.patch(`${API}/Habits\\(:id\\)`, async ({ request }) => {
        patched = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...archived, ...patched });
      }),
    );
    loginAs("bob");
    renderWithProviders(
      <ArchivedHabits habits={[archived]} currentUserId="user-bob-id" />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /archived habits/i }));
    await user.click(screen.getByRole("button", { name: "Restore Old Habit" }));

    await waitFor(() => expect(patched).toEqual({ archived: false }));
  });

  it("does not offer restore to a partner", async () => {
    loginAs("alice");
    renderWithProviders(
      <ArchivedHabits habits={[archived]} currentUserId="user-alice-id" />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /archived habits/i }));

    expect(screen.queryByRole("button", { name: /restore/i })).toBeNull();
    expect(screen.getByText("Archived by owner")).toBeInTheDocument();
  });

  it("shows the server error if restoring fails", async () => {
    server.use(
      http.patch(`${API}/Habits\\(:id\\)`, () =>
        HttpResponse.json({ error: { message: "Nope" } }, { status: 403 }),
      ),
    );
    loginAs("bob");
    renderWithProviders(
      <ArchivedHabits habits={[archived]} currentUserId="user-bob-id" />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /archived habits/i }));
    await user.click(screen.getByRole("button", { name: "Restore Old Habit" }));

    expect(await screen.findByText("Nope")).toBeInTheDocument();
  });
});
