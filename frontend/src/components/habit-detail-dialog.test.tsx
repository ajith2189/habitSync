import { describe, it, expect, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import HabitDetailDialog from "./habit-detail-dialog";
import { renderWithProviders, loginAs } from "@/test/helpers";
import { server } from "@/test/mocks/server";
import { mockAlice, mockHabits, mockMembers, mockUser } from "@/test/mocks/handlers";

const API = "/odata/v4/catalog";
const habit = mockHabits[0];
const habitMembers = mockMembers.filter((m) => m.habit_ID === habit.ID);

function useMembersAndUsers(currentUser: typeof mockUser) {
  const other = currentUser.ID === mockUser.ID ? mockAlice : mockUser;
  server.use(
    http.get(`${API}/HabitMembers`, () =>
      HttpResponse.json({ value: habitMembers }),
    ),
    http.get(`${API}/Users`, () =>
      HttpResponse.json({ value: [currentUser, other] }),
    ),
  );
}

function trackMemberDeletes() {
  const deleted: string[] = [];
  server.use(
    http.delete(`${API}/HabitMembers\\(:id\\)`, ({ params }) => {
      deleted.push(params.id as string);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return deleted;
}

describe("HabitDetailDialog member actions", () => {
  it("lets the owner remove their partner but not themselves", async () => {
    useMembersAndUsers(mockUser);
    const deleted = trackMemberDeletes();
    loginAs("bob");
    renderWithProviders(<HabitDetailDialog habit={habit} onClose={vi.fn()} />);
    const user = userEvent.setup();

    const remove = await screen.findByRole("button", { name: "Remove Alice" });
    expect(screen.queryByRole("button", { name: /^(remove|leave) bob$/i })).toBeNull();

    await user.click(remove);
    await user.click(screen.getByRole("button", { name: "Confirm Remove Alice" }));

    await waitFor(() => expect(deleted).toEqual(["member-2"]));
  });

  it("lets a partner leave, then closes the dialog", async () => {
    useMembersAndUsers(mockAlice);
    const deleted = trackMemberDeletes();
    const onClose = vi.fn();
    loginAs("alice");
    renderWithProviders(<HabitDetailDialog habit={habit} onClose={onClose} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Leave Alice" }));
    expect(screen.queryByRole("button", { name: /remove bob/i })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Confirm Leave Alice" }));

    await waitFor(() => expect(deleted).toEqual(["member-2"]));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("does not remove anyone until the action is confirmed", async () => {
    useMembersAndUsers(mockUser);
    const deleted = trackMemberDeletes();
    loginAs("bob");
    renderWithProviders(<HabitDetailDialog habit={habit} onClose={vi.fn()} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Remove Alice" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByRole("button", { name: "Remove Alice" })).toBeInTheDocument();
    expect(deleted).toEqual([]);
  });

  it("shows the server error when removal fails", async () => {
    useMembersAndUsers(mockUser);
    server.use(
      http.delete(`${API}/HabitMembers\\(:id\\)`, () =>
        HttpResponse.json({ error: { message: "Not allowed" } }, { status: 403 }),
      ),
    );
    loginAs("bob");
    renderWithProviders(<HabitDetailDialog habit={habit} onClose={vi.fn()} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Remove Alice" }));
    await user.click(screen.getByRole("button", { name: "Confirm Remove Alice" }));

    expect(await screen.findByText("Not allowed")).toBeInTheDocument();
  });
});
