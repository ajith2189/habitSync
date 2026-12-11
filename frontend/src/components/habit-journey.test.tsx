import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import HabitJourney from "./habit-journey";
import { renderWithProviders, loginAs } from "@/test/helpers";
import { server } from "@/test/mocks/server";
import { addDays, getTodayDate } from "@/lib/dates";
import type { Habit } from "@/types/odata";

const API = "/odata/v4/catalog";
const today = getTodayDate();

const bob = { ID: "user-bob-id", name: "Bob", email: "bob@example.com" };
const alice = { ID: "user-alice-id", name: "Alice", email: "alice@example.com" };

const participants = (bobDone = false) => [
  { user: bob, completedToday: bobDone, isCurrentUser: true },
  { user: alice, completedToday: false, isCurrentUser: false },
];

const habitStarting = (daysAgo: number, overrides: Partial<Habit> = {}): Habit => ({
  ID: "habit-1",
  name: "Morning Run",
  description: null,
  archived: false,
  owner_ID: bob.ID,
  targetDays: 21,
  startDate: addDays(today, -daysAgo),
  ...overrides,
});

function historyFor(user_ID: string, dates: string[]) {
  return dates.map((date) => ({ ID: `${user_ID}-${date}`, habit_ID: "habit-1", user_ID, date }));
}

function serveHistory(rows: ReturnType<typeof historyFor>) {
  server.use(http.get(`${API}/Completions`, () => HttpResponse.json({ value: rows })));
}

describe("HabitJourney", () => {
  it("shows the day counter and days remaining", async () => {
    serveHistory([]);
    loginAs("bob");
    renderWithProviders(<HabitJourney habit={habitStarting(0)} participants={participants()} />);

    expect(screen.getByText("Day 1 of 21")).toBeInTheDocument();
    expect(screen.getByText("20 days to go")).toBeInTheDocument();
    expect(screen.getByText("0 of 21 days completed")).toBeInTheDocument();
  });

  it("draws a chain per participant from the completion history", async () => {
    serveHistory([
      ...historyFor(bob.ID, [addDays(today, -2), addDays(today, -1)]),
      ...historyFor(alice.ID, [addDays(today, -1)]),
    ]);
    loginAs("bob");
    renderWithProviders(<HabitJourney habit={habitStarting(3)} participants={participants()} />);

    expect(await screen.findByRole("img", { name: "You: 2 of 21 days completed" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Alice: 1 of 21 days completed" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: /completed days/i })).toHaveAttribute("aria-valuenow", "2");
  });

  it("ignores completions that belong to other habits", async () => {
    server.use(
      http.get(`${API}/Completions`, () =>
        HttpResponse.json({
          value: [{ ID: "x", habit_ID: "other-habit", user_ID: bob.ID, date: today }],
        }),
      ),
    );
    loginAs("bob");
    renderWithProviders(<HabitJourney habit={habitStarting(0)} participants={participants()} />);

    expect(await screen.findByRole("img", { name: "You: 0 of 21 days completed" })).toBeInTheDocument();
  });

  it("encourages recovery after a missed day without blaming", async () => {
    serveHistory(historyFor(bob.ID, [addDays(today, -3)]));
    loginAs("bob");
    renderWithProviders(<HabitJourney habit={habitStarting(3)} participants={participants()} />);

    expect(await screen.findByText(/never miss twice/i)).toBeInTheDocument();
  });

  describe("when the challenge is complete", () => {
    const finishedHabit = habitStarting(20);
    const allDays = Array.from({ length: 21 }, (_, i) => addDays(finishedHabit.startDate!, i));

    it("lets the owner extend a 21 day habit to 66 days", async () => {
      serveHistory(historyFor(bob.ID, allDays));
      let patched: Record<string, unknown> | null = null;
      server.use(
        http.patch(`${API}/Habits\\(:id\\)`, async ({ request }) => {
          patched = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({ ...finishedHabit, ...patched });
        }),
      );
      loginAs("bob");
      renderWithProviders(<HabitJourney habit={finishedHabit} participants={participants(true)} />);
      const user = userEvent.setup();

      expect(await screen.findByText(/you have built the habit/i)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /extend to 66 days/i }));

      await waitFor(() => expect(patched).toEqual({ targetDays: 66 }));
    });

    it("does not offer the extension to a partner", async () => {
      serveHistory(historyFor(alice.ID, allDays));
      loginAs("alice");
      renderWithProviders(
        <HabitJourney
          habit={finishedHabit}
          participants={[
            { user: bob, completedToday: false, isCurrentUser: false },
            { user: alice, completedToday: true, isCurrentUser: true },
          ]}
        />,
      );

      expect(await screen.findByText(/you have built the habit/i)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /extend/i })).toBeNull();
    });

    it("celebrates a finished 66 day habit with nothing left to extend", async () => {
      const long = habitStarting(65, { targetDays: 66 });
      const days = Array.from({ length: 66 }, (_, i) => addDays(long.startDate!, i));
      serveHistory(historyFor(bob.ID, days));
      loginAs("bob");
      renderWithProviders(<HabitJourney habit={long} participants={participants(true)} />);

      expect(await screen.findByText(/part of your routine/i)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /extend/i })).toBeNull();
    });
  });
});
