import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import HabitStatsPanel from "./habit-stats-panel";
import { renderWithProviders, loginAs } from "@/test/helpers";
import { server } from "@/test/mocks/server";

describe("HabitStatsPanel", () => {
  it("shows streaks and completion rate from the API", async () => {
    loginAs("bob");
    renderWithProviders(<HabitStatsPanel habitId="habit-1" />);

    expect(await screen.findByText("3 days")).toBeInTheDocument();
    expect(screen.getByText("Current streak")).toBeInTheDocument();
    expect(screen.getByText("7 days")).toBeInTheDocument();
    expect(screen.getByText("Best streak")).toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument();
  });

  it("uses the singular form for a one day streak", async () => {
    server.use(
      http.post("/odata/v4/catalog/getHabitStats", () =>
        HttpResponse.json({
          completionPercentage: 33.33,
          currentStreak: 1,
          longestStreak: 1,
          totalCompletions: 1,
        }),
      ),
    );
    loginAs("bob");
    renderWithProviders(<HabitStatsPanel habitId="habit-1" />);

    expect(await screen.findAllByText("1 day")).toHaveLength(2);
    expect(screen.getByText("33%")).toBeInTheDocument();
  });

  it("shows a fallback message when stats fail to load", async () => {
    server.use(
      http.post("/odata/v4/catalog/getHabitStats", () =>
        HttpResponse.json({ error: { message: "boom" } }, { status: 500 }),
      ),
    );
    loginAs("bob");
    renderWithProviders(<HabitStatsPanel habitId="habit-1" />);

    expect(await screen.findByText(/stats are unavailable/i)).toBeInTheDocument();
  });
});
