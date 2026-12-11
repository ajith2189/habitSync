export const INVITATION_VALID_DAYS = 7;

const DAY_MS = 86_400_000;

export function getInvitationExpiry(createdAt: string, now: Date = new Date()) {
  const msLeft = new Date(createdAt).getTime() + INVITATION_VALID_DAYS * DAY_MS - now.getTime();
  return {
    expired: msLeft <= 0,
    daysLeft: Math.max(0, Math.ceil(msLeft / DAY_MS)),
  };
}
