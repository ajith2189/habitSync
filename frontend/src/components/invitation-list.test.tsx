import { describe, it, expect, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import InvitationList from "./invitation-list";
import { renderWithProviders, loginAs } from "@/test/helpers";
import { server } from "@/test/mocks/server";
import type { Invitation } from "@/types/odata";

const API = "/odata/v4/catalog";
const daysAgo = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toISOString();

const invitation = (overrides: Partial<Invitation> = {}): Invitation => ({
  ID: "inv-1",
  habit_ID: "habit-1",
  token: "abcd1234-0000-0000-0000-000000000000",
  status: "PENDING",
  createdAt: daysAgo(1),
  ...overrides,
});

describe("InvitationList", () => {
  it("renders nothing without invitations", () => {
    loginAs("bob");
    const { container } = renderWithProviders(<InvitationList invitations={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("shows how long each link stays valid", () => {
    loginAs("bob");
    renderWithProviders(<InvitationList invitations={[invitation()]} />);
    expect(screen.getByText("Expires in 6 days")).toBeInTheDocument();
  });

  it("marks old links as expired and disables copying", () => {
    loginAs("bob");
    renderWithProviders(
      <InvitationList invitations={[invitation({ createdAt: daysAgo(8) })]} />,
    );
    expect(screen.getByText("Expired")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /copy link/i })).toBeDisabled();
  });

  it("copies the full invite link", async () => {
    loginAs("bob");
    renderWithProviders(<InvitationList invitations={[invitation()]} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /copy link/i }));

    expect(await navigator.clipboard.readText()).toBe(
      `${window.location.origin}/invite/abcd1234-0000-0000-0000-000000000000`,
    );
    expect(screen.getByText("Copied")).toBeInTheDocument();
  });

  it("explains how to proceed when the clipboard is unavailable", async () => {
    loginAs("bob");
    renderWithProviders(<InvitationList invitations={[invitation()]} />);
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error("denied"));

    await user.click(screen.getByRole("button", { name: /copy link/i }));

    expect(await screen.findByText(/copy it manually/i)).toBeInTheDocument();
  });

  it("revokes an invitation", async () => {
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.patch(`${API}/Invitations\\(:id\\)`, async ({ request }) => {
        patched = (await request.json()) as Record<string, unknown>;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    loginAs("bob");
    renderWithProviders(<InvitationList invitations={[invitation()]} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /revoke invitation abcd1234/i }));

    await waitFor(() => expect(patched).toEqual({ status: "REVOKED" }));
  });

  it("shows the server error when revoking fails", async () => {
    server.use(
      http.patch(`${API}/Invitations\\(:id\\)`, () =>
        HttpResponse.json({ error: { message: "Only pending invitations can be revoked" } }, { status: 409 }),
      ),
    );
    loginAs("bob");
    renderWithProviders(<InvitationList invitations={[invitation()]} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /revoke invitation/i }));

    expect(await screen.findByText(/only pending invitations/i)).toBeInTheDocument();
  });
});
