import { describe, it, expect, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CreateHabitDialog from "./create-habit-dialog";
import { renderWithProviders, loginAs } from "@/test/helpers";

describe("CreateHabitDialog", () => {
  it("renders nothing when closed", () => {
    loginAs("bob");
    const { container } = renderWithProviders(
      <CreateHabitDialog open={false} onClose={vi.fn()} />,
    );

    expect(container.innerHTML).toBe("");
  });

  it("renders form when open", () => {
    loginAs("bob");
    renderWithProviders(
      <CreateHabitDialog open={true} onClose={vi.fn()} />,
    );

    expect(screen.getByRole("heading", { name: /create new habit/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/habit name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create habit/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
  });

  it("disables create button when name is empty", () => {
    loginAs("bob");
    renderWithProviders(
      <CreateHabitDialog open={true} onClose={vi.fn()} />,
    );

    expect(screen.getByRole("button", { name: /create habit/i })).toBeDisabled();
  });

  it("enables create button when name is typed", async () => {
    loginAs("bob");
    renderWithProviders(
      <CreateHabitDialog open={true} onClose={vi.fn()} />,
    );
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/habit name/i), "New Habit");

    expect(screen.getByRole("button", { name: /create habit/i })).toBeEnabled();
  });

  it("calls onClose when cancel is clicked", async () => {
    loginAs("bob");
    const onClose = vi.fn();
    renderWithProviders(
      <CreateHabitDialog open={true} onClose={onClose} />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /cancel/i }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("calls onClose when X button is clicked", async () => {
    loginAs("bob");
    const onClose = vi.fn();
    renderWithProviders(
      <CreateHabitDialog open={true} onClose={onClose} />,
    );
    const user = userEvent.setup();

    const buttons = screen.getAllByRole("button");
    const closeButton = buttons.find(
      (b) => !b.textContent?.includes("Cancel") && !b.textContent?.includes("Create"),
    );
    if (closeButton) await user.click(closeButton);

    expect(onClose).toHaveBeenCalled();
  });

  it("submits the form and calls onClose", async () => {
    loginAs("bob");
    const onClose = vi.fn();
    renderWithProviders(
      <CreateHabitDialog open={true} onClose={onClose} />,
    );
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/habit name/i), "Meditate");
    await user.type(screen.getByLabelText(/description/i), "10 minutes daily");

    await user.click(screen.getByRole("button", { name: /create habit/i }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });
});
