const { today } = require("../srv/lib/dates");

describe("today", () => {
  const lateEveningUTC = new Date("2026-12-11T23:30:00Z");

  it("uses the configured default zone (Europe/Berlin)", () => {
    expect(today(lateEveningUTC)).toBe("2026-12-12");
  });

  it("respects an explicit time zone", () => {
    expect(today(lateEveningUTC, "America/New_York")).toBe("2026-12-11");
  });

  it("formats as zero-padded YYYY-MM-DD", () => {
    expect(today(new Date("2026-01-05T12:00:00Z"))).toBe("2026-01-05");
  });
});
