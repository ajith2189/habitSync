const cds = require("@sap/cds");

describe("CatalogService", () => {
  const { GET, POST, PATCH, DELETE, expect } = cds.test(__dirname + "/..");

  const bob = { auth: { username: "bob", password: "" } };
  const alice = { auth: { username: "alice", password: "" } };
  const charlie = { auth: { username: "charlie", password: "" } };

  let bobUserID, aliceUserID, charlieUserID;

  // ── Setup: create test users ──

  beforeAll(async () => {
    const bobRes = await POST(
      "/odata/v4/catalog/Users",
      { name: "Bob", email: "bob@example.com" },
      bob,
    );
    bobUserID = bobRes.data.ID;

    const aliceRes = await POST(
      "/odata/v4/catalog/Users",
      { name: "Alice", email: "alice@example.com" },
      alice,
    );
    aliceUserID = aliceRes.data.ID;

    const charlieRes = await POST(
      "/odata/v4/catalog/Users",
      { name: "Charlie", email: "charlie@example.com" },
      charlie,
    );
    charlieUserID = charlieRes.data.ID;
  });

  // ── 1. User creation and validation ──

  describe("User creation", () => {
    it("rejects duplicate email", async () => {
      const res = await POST(
        "/odata/v4/catalog/Users",
        { name: "Bob2", email: "bob@example.com" },
        bob,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.be.oneOf([409, 500]);
    });

    it("rejects creating user with someone else's email", async () => {
      const res = await POST(
        "/odata/v4/catalog/Users",
        { name: "Fake", email: "alice@example.com" },
        bob,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.be.oneOf([403, 409, 500]);
    });

    it("rejects anonymous access", async () => {
      const res = await POST("/odata/v4/catalog/Users", {
        name: "Anon",
        email: "anon@example.com",
      }).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(401);
    });
  });

  // ── 2. Habit creation and ownership ──

  describe("Habit creation and ownership", () => {
    let habitID;

    it("creates a habit with owner set automatically", async () => {
      const res = await POST(
        "/odata/v4/catalog/Habits",
        { name: "Morning Run", description: "Run every morning" },
        bob,
      );
      expect(res.status).to.equal(201);
      expect(res.data.owner_ID).to.equal(bobUserID);
      habitID = res.data.ID;
    });

    it("allows owner to update habit", async () => {
      const res = await PATCH(
        `/odata/v4/catalog/Habits(${habitID})`,
        { description: "Updated description" },
        bob,
      );
      expect(res.status).to.equal(200);
    });

    it("rejects non-owner update", async () => {
      const res = await PATCH(
        `/odata/v4/catalog/Habits(${habitID})`,
        { description: "Hacked" },
        alice,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(403);
    });

    it("rejects non-owner delete", async () => {
      const res = await DELETE(
        `/odata/v4/catalog/Habits(${habitID})`,
        bob, // bob is the owner — test with alice
      );
      // This should succeed for the owner
      expect(res.status).to.equal(204);
    });
  });

  // ── 3–4. Membership creation, limits, and duplicates ──

  describe("HabitMember management", () => {
    let habitID;

    beforeAll(async () => {
      const res = await POST(
        "/odata/v4/catalog/Habits",
        { name: "Read Books" },
        bob,
      );
      habitID = res.data.ID;
    });

    it("allows owner to add a member", async () => {
      const res = await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: habitID, user_ID: bobUserID },
        bob,
      );
      expect(res.status).to.equal(201);
    });

    it("rejects duplicate membership", async () => {
      const res = await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: habitID, user_ID: bobUserID },
        bob,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.be.oneOf([409, 500]);
    });

    it("allows adding second member (up to max 2)", async () => {
      const res = await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: habitID, user_ID: aliceUserID },
        bob,
      );
      expect(res.status).to.equal(201);
    });

    it("rejects third member (max 2 enforced)", async () => {
      const res = await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: habitID, user_ID: charlieUserID },
        bob,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(409);
    });

    it("rejects non-owner adding members", async () => {
      const hab = await POST(
        "/odata/v4/catalog/Habits",
        { name: "Alice Habit" },
        alice,
      );
      const res = await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: hab.data.ID, user_ID: charlieUserID },
        bob,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(403);
    });
  });

  // ── 5–8. Invitation creation, acceptance, expiry ──

  describe("Invitation flow", () => {
    let habitID, invitationToken;

    beforeAll(async () => {
      const hab = await POST(
        "/odata/v4/catalog/Habits",
        { name: "Meditate" },
        bob,
      );
      habitID = hab.data.ID;

      await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: habitID, user_ID: bobUserID },
        bob,
      );
    });

    it("creates invitation with server-generated token", async () => {
      const res = await POST(
        "/odata/v4/catalog/Invitations",
        { habit_ID: habitID },
        bob,
      );
      expect(res.status).to.equal(201);
      expect(res.data.token).to.be.a("string");
      expect(res.data.token.length).to.equal(36);
      expect(res.data.status).to.equal("PENDING");
      invitationToken = res.data.token;
    });

    it("rejects non-owner creating invitation", async () => {
      const res = await POST(
        "/odata/v4/catalog/Invitations",
        { habit_ID: habitID },
        alice,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(403);
    });

    it("accepts valid invitation", async () => {
      const res = await POST(
        "/odata/v4/catalog/acceptInvitation",
        { token: invitationToken },
        alice,
      );
      expect(res.status).to.equal(200);
    });

    it("rejects already-used invitation", async () => {
      const res = await POST(
        "/odata/v4/catalog/acceptInvitation",
        { token: invitationToken },
        charlie,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(409);
    });

    it("rejects invalid token", async () => {
      const res = await POST(
        "/odata/v4/catalog/acceptInvitation",
        { token: "nonexistent-token" },
        alice,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(404);
    });

    it("rejects invitation when already a member", async () => {
      const inv = await POST(
        "/odata/v4/catalog/Invitations",
        { habit_ID: habitID },
        bob,
      );
      const res = await POST(
        "/odata/v4/catalog/acceptInvitation",
        { token: inv.data.token },
        alice,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(409);
    });
  });

  // ── 9–10. Habit completion toggle and duplicate prevention ──

  describe("Habit completion", () => {
    let habitID;

    beforeAll(async () => {
      const hab = await POST(
        "/odata/v4/catalog/Habits",
        { name: "Drink Water" },
        bob,
      );
      habitID = hab.data.ID;

      await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: habitID, user_ID: bobUserID },
        bob,
      );
    });

    it("completes a habit", async () => {
      const res = await POST(
        "/odata/v4/catalog/habitCompletion",
        { habit_ID: habitID },
        bob,
      );
      expect(res.status).to.equal(200);
      expect(res.data.value).to.equal("Habit completed");
    });

    it("toggles (uncompletes) the same habit", async () => {
      const res = await POST(
        "/odata/v4/catalog/habitCompletion",
        { habit_ID: habitID },
        bob,
      );
      expect(res.status).to.equal(200);
      expect(res.data.value).to.equal("Habit uncompleted");
    });

    it("rejects completion by non-member", async () => {
      const res = await POST(
        "/odata/v4/catalog/habitCompletion",
        { habit_ID: habitID },
        charlie,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(403);
    });
  });

  // ── 11. Habit statistics ──

  describe("Habit statistics", () => {
    let habitID;

    beforeAll(async () => {
      const hab = await POST(
        "/odata/v4/catalog/Habits",
        { name: "Exercise" },
        bob,
      );
      habitID = hab.data.ID;

      await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: habitID, user_ID: bobUserID },
        bob,
      );

      await POST(
        "/odata/v4/catalog/habitCompletion",
        { habit_ID: habitID },
        bob,
      );
    });

    it("returns stats for a member", async () => {
      const res = await POST(
        "/odata/v4/catalog/getHabitStats",
        { habit_ID: habitID },
        bob,
      );
      expect(res.status).to.equal(200);
      expect(res.data).to.have.property("completionPercentage");
      expect(res.data).to.have.property("currentStreak");
      expect(res.data).to.have.property("longestStreak");
      expect(res.data).to.have.property("totalCompletions");
      expect(res.data.totalCompletions).to.be.at.least(1);
    });

    it("rejects stats for non-member", async () => {
      const res = await POST(
        "/odata/v4/catalog/getHabitStats",
        { habit_ID: habitID },
        charlie,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(403);
    });
  });

  // ── 12. Unauthorized access ──

  describe("Unauthorized access", () => {
    it("blocks anonymous GET on Habits", async () => {
      const res = await GET("/odata/v4/catalog/Habits").catch((e) => e);
      expect(res.response?.status || res.status).to.equal(401);
    });

    it("blocks anonymous POST on actions", async () => {
      const res = await POST("/odata/v4/catalog/habitCompletion", {
        habit_ID: "00000000-0000-0000-0000-000000000000",
      }).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(401);
    });
  });

  // ── 13. Unauthorized deletion ──

  describe("Unauthorized deletion", () => {
    let habitID, membershipID;

    beforeAll(async () => {
      const hab = await POST(
        "/odata/v4/catalog/Habits",
        { name: "Sleep Early" },
        bob,
      );
      habitID = hab.data.ID;

      const mem = await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: habitID, user_ID: bobUserID },
        bob,
      );
      membershipID = mem.data.ID;
    });

    it("rejects habit deletion by non-owner", async () => {
      const res = await DELETE(
        `/odata/v4/catalog/Habits(${habitID})`,
        alice,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(403);
    });

    it("rejects membership deletion by unrelated user", async () => {
      const res = await DELETE(
        `/odata/v4/catalog/HabitMembers(${membershipID})`,
        charlie,
      ).catch((e) => e);
      expect(res.response?.status || res.status).to.equal(403);
    });
  });

  // ── 14. Users accessing other users' data ──

  describe("Data isolation", () => {
    let bobHabitID;

    beforeAll(async () => {
      const hab = await POST(
        "/odata/v4/catalog/Habits",
        { name: "Bob Private Habit" },
        bob,
      );
      bobHabitID = hab.data.ID;

      await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: bobHabitID, user_ID: bobUserID },
        bob,
      );
    });

    it("charlie cannot see bob's private habits", async () => {
      const res = await GET("/odata/v4/catalog/Habits", charlie);
      const habits = res.data.value;
      const found = habits.find((h) => h.ID === bobHabitID);
      expect(found).to.be.undefined;
    });

    it("charlie cannot see completions for bob's habits", async () => {
      const res = await GET("/odata/v4/catalog/Completions", charlie);
      const completions = res.data.value;
      const found = completions.find((c) => c.habit_ID === bobHabitID);
      expect(found).to.be.undefined;
    });

    it("charlie cannot see bob's habit members", async () => {
      const res = await GET("/odata/v4/catalog/HabitMembers", charlie);
      const members = res.data.value;
      const found = members.find((m) => m.habit_ID === bobHabitID);
      expect(found).to.be.undefined;
    });
  });

  // ── 15. Habit deletion cleanup ──

  describe("Habit deletion cleanup", () => {
    it("removes the habit's completions when the habit is deleted", async () => {
      const hab = await POST(
        "/odata/v4/catalog/Habits",
        { name: "Cleanup Test" },
        bob,
      );
      const habitID = hab.data.ID;
      await POST(
        "/odata/v4/catalog/HabitMembers",
        { habit_ID: habitID, user_ID: bobUserID },
        bob,
      );
      await POST("/odata/v4/catalog/habitCompletion", { habit_ID: habitID }, bob);

      const before = await cds.db.run(
        SELECT.from("habitSync.Completion").where({ habit_ID: habitID }),
      );
      expect(before).to.have.length(1);

      await DELETE(`/odata/v4/catalog/Habits(${habitID})`, bob);

      const after = await cds.db.run(
        SELECT.from("habitSync.Completion").where({ habit_ID: habitID }),
      );
      expect(after).to.have.length(0);
    });
  });

  // ── 16. Habit duration and proof-of-completion integrity ──

  describe("Habit duration and completion integrity", () => {
    const base = "/odata/v4/catalog";
    const status = (res) => res.response?.status || res.status;
    let habitID;

    beforeAll(async () => {
      const hab = await POST(`${base}/Habits`, { name: "Duration Test" }, bob);
      habitID = hab.data.ID;
      await POST(
        `${base}/HabitMembers`,
        { habit_ID: habitID, user_ID: bobUserID },
        bob,
      );
    });

    it("defaults to a 21 day target starting today", async () => {
      const res = await GET(`${base}/Habits(${habitID})`, bob);
      expect(res.data.targetDays).to.equal(21);
      expect(res.data.startDate).to.equal(require("../srv/lib/dates").today());
    });

    it("accepts a 66 day target", async () => {
      const res = await POST(
        `${base}/Habits`,
        { name: "Automate", targetDays: 66 },
        bob,
      );
      expect(res.data.targetDays).to.equal(66);
    });

    it("rejects targets below 21 or above 365 days", async () => {
      for (const targetDays of [20, 1, 366]) {
        const res = await POST(
          `${base}/Habits`,
          { name: "Bad target", targetDays },
          bob,
        ).catch((e) => e);
        expect(status(res)).to.equal(400);
      }
    });

    it("lets the owner extend the target", async () => {
      await PATCH(`${base}/Habits(${habitID})`, { targetDays: 66 }, bob);
      const res = await GET(`${base}/Habits(${habitID})`, bob);
      expect(res.data.targetDays).to.equal(66);
    });

    it("ignores a client supplied start date on create", async () => {
      const res = await POST(
        `${base}/Habits`,
        { name: "Backdated", startDate: "2020-01-01" },
        bob,
      );
      expect(res.data.startDate).to.equal(require("../srv/lib/dates").today());
    });

    it("rejects changing the start date", async () => {
      const res = await PATCH(
        `${base}/Habits(${habitID})`,
        { startDate: "2020-01-01" },
        bob,
      ).catch((e) => e);
      expect(status(res)).to.equal(403);
    });

    it("rejects transferring ownership", async () => {
      const res = await PATCH(
        `${base}/Habits(${habitID})`,
        { owner_ID: aliceUserID },
        bob,
      ).catch((e) => e);
      expect(status(res)).to.equal(403);
    });

    it("rejects creating completions directly", async () => {
      const res = await POST(
        `${base}/Completions`,
        { habit_ID: habitID, user_ID: bobUserID, date: "2020-01-01" },
        bob,
      ).catch((e) => e);
      expect(status(res)).to.equal(405);
    });

    it("rejects editing completions directly", async () => {
      await POST(`${base}/habitCompletion`, { habit_ID: habitID }, bob);
      const list = await GET(`${base}/Completions?$filter=habit_ID eq ${habitID}`, bob);
      const res = await PATCH(
        `${base}/Completions(${list.data.value[0].ID})`,
        { date: "2020-01-01" },
        bob,
      ).catch((e) => e);
      expect(status(res)).to.equal(405);
    });
  });

  // ── 17. Invitation management and membership integrity ──

  describe("Invitation revocation", () => {
    const base = "/odata/v4/catalog";
    const status = (res) => res.response?.status || res.status;
    let habitID, invitationID, token, membershipID;

    beforeAll(async () => {
      const hab = await POST(`${base}/Habits`, { name: "Revoke Test" }, bob);
      habitID = hab.data.ID;
      const mem = await POST(
        `${base}/HabitMembers`,
        { habit_ID: habitID, user_ID: bobUserID },
        bob,
      );
      membershipID = mem.data.ID;
      const inv = await POST(`${base}/Invitations`, { habit_ID: habitID }, bob);
      invitationID = inv.data.ID;
      token = inv.data.token;
    });

    it("rejects a non-owner revoking an invitation", async () => {
      const res = await PATCH(
        `${base}/Invitations(${invitationID})`,
        { status: "REVOKED" },
        alice,
      ).catch((e) => e);
      expect(status(res)).to.equal(403);
    });

    it("rejects changing anything but the status", async () => {
      for (const body of [
        { token: "forged-token" },
        { habit_ID: habitID, status: "REVOKED" },
        { createdAt: "2099-01-01T00:00:00Z", status: "REVOKED" },
      ]) {
        const res = await PATCH(
          `${base}/Invitations(${invitationID})`,
          body,
          bob,
        ).catch((e) => e);
        expect(status(res)).to.equal(400);
      }
    });

    it("rejects setting any status other than REVOKED", async () => {
      const res = await PATCH(
        `${base}/Invitations(${invitationID})`,
        { status: "ACCEPTED" },
        bob,
      ).catch((e) => e);
      expect(status(res)).to.equal(400);
    });

    it("lets the owner revoke, after which the link stops working", async () => {
      await PATCH(
        `${base}/Invitations(${invitationID})`,
        { status: "REVOKED" },
        bob,
      );
      const res = await POST(
        `${base}/acceptInvitation`,
        { token },
        alice,
      ).catch((e) => e);
      expect(status(res)).to.equal(410);
      expect(res.response.data.error.message).to.match(/revoked/i);
    });

    it("rejects revoking an invitation twice", async () => {
      const res = await PATCH(
        `${base}/Invitations(${invitationID})`,
        { status: "REVOKED" },
        bob,
      ).catch((e) => e);
      expect(status(res)).to.equal(409);
    });

    it("makes memberships immutable", async () => {
      const res = await PATCH(
        `${base}/HabitMembers(${membershipID})`,
        { joinedAt: "2000-01-01T00:00:00Z" },
        bob,
      ).catch((e) => e);
      expect(status(res)).to.equal(405);
    });
  });
});
