import { describe, it, expect } from "vitest";
import { getInvitationExpiry } from "./invitations";

const created = "2026-12-01T12:00:00Z";

describe("getInvitationExpiry", () => {
  it("is valid for 7 days", () => {
    expect(getInvitationExpiry(created, new Date("2026-12-01T12:00:00Z"))).toEqual({ expired: false, daysLeft: 7 });
  });

  it("rounds a partial day up", () => {
    expect(getInvitationExpiry(created, new Date("2026-12-07T13:00:00Z"))).toEqual({ expired: false, daysLeft: 1 });
  });

  it("expires after exactly 7 days", () => {
    expect(getInvitationExpiry(created, new Date("2026-12-08T12:00:00Z"))).toEqual({ expired: true, daysLeft: 0 });
    expect(getInvitationExpiry(created, new Date("2026-12-20T00:00:00Z")).expired).toBe(true);
  });
});
