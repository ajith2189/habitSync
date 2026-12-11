import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HabitCard from "./habit-card";
import { renderWithProviders, loginAs } from "@/test/helpers";
import type { Habit } from "@/types/odata";

const habit: Habit = {
  ID: "habit-1",
  name: "Morning Run",
  description: "Run every morning for 30 minutes",
  archived: false,
  owner_ID: "user-bob-id",
};

const participants = [
  {
    user: { ID: "user-bob-id", name: "Bob", email: "bob@example.com" },
    completedToday: false,
    isCurrentUser: true,
  },
  {
    user: { ID: "user-alice-id", name: "Alice", email: "alice@example.com" },
    completedToday: false,
    isCurrentUser: false,
  },
];

describe("HabitCard", () => {
  it("renders habit name", () => {
    loginAs("bob");
    renderWithProviders(
      <HabitCard
        habit={habit}
        participants={participants}
        currentUserCompleted={false}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(screen.getByText("Morning Run")).toBeInTheDocument();
  });

  it("shows participant names", () => {
    loginAs("bob");
    renderWithProviders(
      <HabitCard
        habit={habit}
        participants={participants}
        currentUserCompleted={false}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(screen.getAllByText("You").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Alice").length).toBeGreaterThanOrEqual(1);
  });

  it("shows 'Mark as done' when not completed", () => {
    loginAs("bob");
    renderWithProviders(
      <HabitCard
        habit={habit}
        participants={participants}
        currentUserCompleted={false}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: /mark as done/i }),
    ).toBeInTheDocument();
  });

  it("shows 'Mark as incomplete' when completed", () => {
    loginAs("bob");
    renderWithProviders(
      <HabitCard
        habit={habit}
        participants={participants}
        currentUserCompleted={true}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: /mark as incomplete/i }),
    ).toBeInTheDocument();
  });

  it("shows sharing info", () => {
    loginAs("bob");
    renderWithProviders(
      <HabitCard
        habit={habit}
        participants={participants}
        currentUserCompleted={false}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(screen.getByText("With Alice")).toBeInTheDocument();
  });

  it("shows progress ratio", () => {
    loginAs("bob");
    renderWithProviders(
      <HabitCard
        habit={habit}
        participants={participants}
        currentUserCompleted={false}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(screen.getByText("0/2")).toBeInTheDocument();
  });

  it("has expand button", () => {
    loginAs("bob");
    renderWithProviders(
      <HabitCard
        habit={habit}
        participants={participants}
        currentUserCompleted={false}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: /expand/i }),
    ).toBeInTheDocument();
  });

  it("expands to show today's progress when clicked", async () => {
    loginAs("bob");
    renderWithProviders(
      <HabitCard
        habit={habit}
        participants={participants}
        currentUserCompleted={false}
        onOpenDetail={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /expand/i }));

    expect(screen.getByText("Today's Progress")).toBeInTheDocument();
    expect(screen.getByText("0 of 2 completed")).toBeInTheDocument();
  });

  it("shows the user's streak stats once expanded", async () => {
    loginAs("bob");
    renderWithProviders(
      <HabitCard
        habit={habit}
        participants={participants}
        currentUserCompleted={false}
        onOpenDetail={vi.fn()}
      />,
    );
    const user = userEvent.setup();

    expect(screen.queryByText("Your stats")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /expand/i }));

    expect(await screen.findByText("Current streak")).toBeInTheDocument();
    expect(screen.getByText("3 days")).toBeInTheDocument();
  });

  it("renders without description when null", () => {
    loginAs("bob");
    const noDescHabit = { ...habit, description: null };
    renderWithProviders(
      <HabitCard
        habit={noDescHabit}
        participants={participants}
        currentUserCompleted={false}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(screen.getByText("Morning Run")).toBeInTheDocument();
  });
});
