const cds = require("@sap/cds");
const crypto = require("crypto");
const { getCurrentUser } = require("./lib/auth");
const { today: getToday } = require("./lib/dates");

module.exports = class CatalogService extends cds.ApplicationService {
  async init() {
    const EMPTY_UUID = "00000000-0000-0000-0000-000000000000";

    async function getAccessibleHabitIDs(user) {
      const memberships = await SELECT.from("habitSync.HabitMember")
        .columns("habit_ID")
        .where({ user_ID: user.ID });
      const owned = await SELECT.from("habitSync.Habit")
        .columns("ID")
        .where({ owner_ID: user.ID });
      return [
        ...new Set([
          ...memberships.map((m) => m.habit_ID),
          ...owned.map((h) => h.ID),
        ]),
      ];
    }

    function safeInFilter(ids) {
      return ids.length > 0 ? ids : [EMPTY_UUID];
    }

    // ── READ restrictions (row-level filtering) ──

    this.before("READ", "Users", async (req) => {
      const email = `${req.user.id}@example.com`;
      const user = await SELECT.one
        .from("habitSync.User")
        .where({ email });

      if (!user) {
        req.query.where({ email });
        return;
      }

      const habitIDs = await getAccessibleHabitIDs(user);
      const visibleIDs = new Set([user.ID]);

      if (habitIDs.length > 0) {
        const partners = await SELECT.from("habitSync.HabitMember")
          .columns("user_ID")
          .where({ habit_ID: { in: habitIDs } });
        partners.forEach((p) => visibleIDs.add(p.user_ID));
      }

      req.query.where({ ID: { in: [...visibleIDs] } });
    });

    this.before("READ", "Habits", async (req) => {
      const user = await getCurrentUser(req);
      const ids = await getAccessibleHabitIDs(user);
      req.query.where({ ID: { in: safeInFilter(ids) } });
    });

    this.before("READ", "HabitMembers", async (req) => {
      const user = await getCurrentUser(req);
      const ids = await getAccessibleHabitIDs(user);
      req.query.where({ habit_ID: { in: safeInFilter(ids) } });
    });

    this.before("READ", "Invitations", async (req) => {
      const user = await getCurrentUser(req);
      const owned = await SELECT.from("habitSync.Habit")
        .columns("ID")
        .where({ owner_ID: user.ID });
      const ids = owned.map((h) => h.ID);
      req.query.where({ habit_ID: { in: safeInFilter(ids) } });
    });

    this.before("READ", "Completions", async (req) => {
      const user = await getCurrentUser(req);
      const ids = await getAccessibleHabitIDs(user);
      req.query.where({ habit_ID: { in: safeInFilter(ids) } });
    });

    // ── User CRUD ──

    this.before("CREATE", "Users", async (req) => {
      const expectedEmail = `${req.user.id}@example.com`;
      if (req.data.email !== expectedEmail) {
        return req.reject(403, "Can only create a user profile for yourself");
      }
      const existing = await SELECT.one
        .from("habitSync.User")
        .where({ email: req.data.email });
      if (existing) {
        return req.reject(409, "A user with this email already exists");
      }
    });

    this.before("UPDATE", "Users", async (req) => {
      const user = await getCurrentUser(req);
      if (req.data.ID !== user.ID) {
        return req.reject(403, "Can only update your own profile");
      }
      if (req.data.email && req.data.email !== user.email) {
        return req.reject(403, "Cannot change email address");
      }
    });

    this.before("DELETE", "Users", async (req) => {
      const user = await getCurrentUser(req);
      if (req.data.ID !== user.ID) {
        return req.reject(403, "Can only delete your own account");
      }
    });

    // ── Habit CRUD ──

    this.before("CREATE", "Habits", async (req) => {
      const user = await getCurrentUser(req);
      req.data.owner_ID = user.ID;
      req.data.startDate = getToday();
    });

    this.before("UPDATE", "Habits", async (req) => {
      const user = await getCurrentUser(req);
      const habit = await SELECT.one
        .from("habitSync.Habit")
        .where({ ID: req.data.ID });
      if (!habit) {
        return req.reject(404, "Habit not found");
      }
      if (habit.owner_ID !== user.ID) {
        return req.reject(403, "Only the habit owner can modify this habit");
      }
      if (req.data.startDate !== undefined) {
        return req.reject(403, "The start date cannot be changed");
      }
      if (req.data.owner_ID && req.data.owner_ID !== habit.owner_ID) {
        return req.reject(403, "Habit ownership cannot be transferred");
      }
    });

    this.before("DELETE", "Habits", async (req) => {
      const user = await getCurrentUser(req);
      const habit = await SELECT.one
        .from("habitSync.Habit")
        .where({ ID: req.data.ID });
      if (!habit) {
        return req.reject(404, "Habit not found");
      }
      if (habit.owner_ID !== user.ID) {
        return req.reject(403, "Only the habit owner can delete this habit");
      }

      await DELETE.from("habitSync.Completion").where({ habit_ID: habit.ID });
    });

    // ── HabitMember CRUD ──

    this.before("CREATE", "HabitMembers", async (req) => {
      const user = await getCurrentUser(req);
      const { habit_ID, user_ID } = req.data;

      if (!habit_ID || !user_ID) {
        return req.reject(400, "Habit and user are required");
      }

      const habit = await SELECT.one
        .from("habitSync.Habit")
        .where({ ID: habit_ID });
      if (!habit) {
        return req.reject(404, "Habit not found");
      }
      if (habit.owner_ID !== user.ID) {
        return req.reject(403, "Only the habit owner can add members");
      }

      const existing = await SELECT.one
        .from("habitSync.HabitMember")
        .where({ habit_ID, user_ID });
      if (existing) {
        return req.reject(409, "User is already a member of this habit");
      }

      const members = await SELECT.from("habitSync.HabitMember").where({
        habit_ID,
      });
      if (members.length >= 2) {
        return req.reject(409, "A habit can have maximum 2 members");
      }
    });

    this.before("DELETE", "HabitMembers", async (req) => {
      const user = await getCurrentUser(req);
      const member = await SELECT.one
        .from("habitSync.HabitMember")
        .where({ ID: req.data.ID });
      if (!member) {
        return req.reject(404, "Membership not found");
      }
      const habit = await SELECT.one
        .from("habitSync.Habit")
        .where({ ID: member.habit_ID });
      if (habit.owner_ID !== user.ID && member.user_ID !== user.ID) {
        return req.reject(
          403,
          "Only the habit owner or the member can remove membership",
        );
      }
    });

    // ── Invitation CRUD ──

    this.before("CREATE", "Invitations", async (req) => {
      const user = await getCurrentUser(req);
      const { habit_ID } = req.data;

      if (!habit_ID) {
        return req.reject(400, "Habit is required");
      }

      const habit = await SELECT.one
        .from("habitSync.Habit")
        .where({ ID: habit_ID });
      if (!habit) {
        return req.reject(404, "Habit not found");
      }
      if (habit.owner_ID !== user.ID) {
        return req.reject(403, "Only the habit owner can create invitations");
      }

      req.data.token = crypto.randomUUID();
      req.data.status = "PENDING";
      req.data.createdAt = new Date().toISOString();
    });

    this.before("UPDATE", "Invitations", async (req) => {
      const user = await getCurrentUser(req);
      const invitation = await SELECT.one
        .from("habitSync.Invitation")
        .where({ ID: req.data.ID });
      if (!invitation) {
        return req.reject(404, "Invitation not found");
      }
      const habit = await SELECT.one
        .from("habitSync.Habit")
        .where({ ID: invitation.habit_ID });
      if (!habit || habit.owner_ID !== user.ID) {
        return req.reject(403, "Only the habit owner can modify invitations");
      }
      const forbidden = Object.keys(req.data).filter(
        (key) => !["ID", "status"].includes(key),
      );
      if (forbidden.length > 0 || req.data.status !== "REVOKED") {
        return req.reject(400, "Invitations can only be revoked");
      }
      if (invitation.status !== "PENDING") {
        return req.reject(409, "Only pending invitations can be revoked");
      }
    });

    this.before("UPDATE", "HabitMembers", (req) =>
      req.reject(405, "Memberships cannot be modified"),
    );

    this.before("DELETE", "Invitations", async (req) => {
      const user = await getCurrentUser(req);
      const invitation = await SELECT.one
        .from("habitSync.Invitation")
        .where({ ID: req.data.ID });
      if (!invitation) {
        return req.reject(404, "Invitation not found");
      }
      const habit = await SELECT.one
        .from("habitSync.Habit")
        .where({ ID: invitation.habit_ID });
      if (!habit || habit.owner_ID !== user.ID) {
        return req.reject(403, "Only the habit owner can delete invitations");
      }
    });

    // ── Completions are written only by the habitCompletion action ──

    this.before(["CREATE", "UPDATE"], "Completions", (req) =>
      req.reject(
        405,
        "Completions can only be recorded through the habitCompletion action",
      ),
    );

    // ── Completion DELETE ──

    this.before("DELETE", "Completions", async (req) => {
      const user = await getCurrentUser(req);
      const completion = await SELECT.one
        .from("habitSync.Completion")
        .where({ ID: req.data.ID });
      if (!completion) {
        return req.reject(404, "Completion not found");
      }
      if (completion.user_ID !== user.ID) {
        return req.reject(403, "Can only delete your own completions");
      }
    });

    // ── Accept invitation action ──

    this.on("acceptInvitation", async (req) => {
      const { token } = req.data;

      if (!token) {
        return req.reject(400, "Invitation token is required");
      }

      const invitation = await SELECT.one
        .from("habitSync.Invitation")
        .where({ token });

      if (!invitation) {
        return req.reject(404, "Invitation not found");
      }

      if (invitation.status === "REVOKED") {
        return req.reject(410, "Invitation has been revoked");
      }

      if (invitation.status !== "PENDING") {
        return req.reject(409, "Invitation has already been used");
      }

      const ageInDays =
        (new Date() - new Date(invitation.createdAt)) / (1000 * 60 * 60 * 24);

      if (ageInDays > 7) {
        return req.reject(410, "Invitation has expired");
      }

      const user = await getCurrentUser(req);

      const existingMember = await SELECT.one
        .from("habitSync.HabitMember")
        .where({
          habit_ID: invitation.habit_ID,
          user_ID: user.ID,
        });

      if (existingMember) {
        return req.reject(409, "User is already a member of this habit");
      }

      const members = await SELECT.from("habitSync.HabitMember").where({
        habit_ID: invitation.habit_ID,
      });

      if (members.length >= 2) {
        return req.reject(409, "A habit can have maximum 2 members");
      }

      await INSERT.into("habitSync.HabitMember").entries({
        habit_ID: invitation.habit_ID,
        user_ID: user.ID,
        joinedAt: new Date().toISOString(),
      });

      await UPDATE("habitSync.Invitation")
        .set({ status: "ACCEPTED" })
        .where({ ID: invitation.ID });

      return "Invitation accepted successfully";
    });

    // ── Habit completion action ──

    this.on("habitCompletion", async (req) => {
      const { habit_ID } = req.data;

      if (!habit_ID) {
        return req.reject(400, "Habit ID is required");
      }

      const user = await getCurrentUser(req);

      const membership = await SELECT.one
        .from("habitSync.HabitMember")
        .where({
          habit_ID,
          user_ID: user.ID,
        });

      if (!membership) {
        return req.reject(403, "You are not a member of this habit");
      }

      const today = getToday();

      const completion = await SELECT.one
        .from("habitSync.Completion")
        .where({
          habit_ID,
          user_ID: user.ID,
          date: today,
        });

      if (completion) {
        await DELETE.from("habitSync.Completion").where({
          ID: completion.ID,
        });

        return "Habit uncompleted";
      }

      await INSERT.into("habitSync.Completion").entries({
        habit_ID,
        user_ID: user.ID,
        date: today,
      });

      return "Habit completed";
    });

    // ── Habit stats action ──

    this.on("getHabitStats", async (req) => {
      const { habit_ID } = req.data;

      if (!habit_ID) {
        return req.reject(400, "Habit ID is required");
      }

      const user = await getCurrentUser(req);

      const membership = await SELECT.one
        .from("habitSync.HabitMember")
        .where({ habit_ID, user_ID: user.ID });

      if (!membership) {
        return req.reject(403, "You are not a member of this habit");
      }

      const habit = await SELECT.one
        .from("habitSync.Habit")
        .where({ ID: habit_ID });

      if (!habit) {
        return req.reject(404, "Habit not found");
      }

      const today = getToday();

      const completions = await SELECT.from("habitSync.Completion")
        .columns("date")
        .where({ habit_ID, user_ID: user.ID });

      const completedDates = new Set(
        completions.map((item) => String(item.date).slice(0, 10)),
      );

      const toUTCDate = (dateString) => new Date(`${dateString}T00:00:00Z`);

      const shiftDate = (dateString, days) => {
        const date = toUTCDate(dateString);
        date.setUTCDate(date.getUTCDate() + days);
        return date.toISOString().slice(0, 10);
      };

      let currentStreak = 0;
      let cursor = completedDates.has(today) ? today : shiftDate(today, -1);

      while (completedDates.has(cursor)) {
        currentStreak++;
        cursor = shiftDate(cursor, -1);
      }

      const sortedDates = [...completedDates].sort();
      let longestStreak = 0;
      let runningStreak = 0;
      let previousDate = null;

      for (const date of sortedDates) {
        if (previousDate && shiftDate(previousDate, 1) === date) {
          runningStreak++;
        } else {
          runningStreak = 1;
        }

        longestStreak = Math.max(longestStreak, runningStreak);
        previousDate = date;
      }

      const createdDate = String(habit.createdAt).slice(0, 10);
      const totalDays =
        Math.floor(
          (toUTCDate(today) - toUTCDate(createdDate)) / 86400000,
        ) + 1;

      const eligibleDays = Math.max(1, totalDays);
      const completedDays = [...completedDates].filter(
        (date) => date >= createdDate && date <= today,
      ).length;

      const completionPercentage = Number(
        ((completedDays / eligibleDays) * 100).toFixed(2),
      );

      return {
        completionPercentage,
        currentStreak,
        longestStreak,
        totalCompletions: completedDates.size,
      };
    });

    return super.init();
  }
};
