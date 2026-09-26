const cds = require("@sap/cds");

module.exports = class CatalogService extends cds.ApplicationService {
  async init() {
    // logic to check for duplication of email
    this.before("CREATE", "Users", async (req) => {
      const existingUser = await SELECT.one
        .from("habitSync.User")
        .where({ email: req.data.email });

      if (existingUser) {
        return req.reject(409, "A user with this email already exists");
      }
    });

    // code for creating a new habit

    this.before("CREATE", "Habits", async (req) => {
      const username = req.user.id;

      if (!username || username === "anonymous") {
        return req.reject(
          401,
          "A logged-in user is required to create a habit",
        );
      }

      const user = await SELECT.one
        .from("habitSync.User")
        .where({ email: `${username}@example.com` });

      if (!user) {
        return req.reject(400, "Application user not found");
      }

      req.data.owner_ID = user.ID;
    });

    this.before("UPDATE", "Habits", async (req) => {
  const username = req.user.id;

  if (!username || username === "anonymous") {
    return req.reject(401, "A logged-in user is required");
  }

  const user = await SELECT.one
    .from("habitSync.User")
    .where({ email: `${username}@example.com` });

  if (!user) {
    return req.reject(400, "Application user not found");
  }

  const habit = await SELECT.one
    .from("habitSync.Habit")
    .where({ ID: req.data.ID });

  if (!habit) {
    return req.reject(404, "Habit not found");
  }

  if (habit.owner_ID !== user.ID) {
    return req.reject(403, "Only the habit owner can modify this habit");
  }
});

    return super.init();
  }
};
