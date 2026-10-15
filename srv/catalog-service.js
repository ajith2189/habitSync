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

    // Prevent duplicate members and more than 2 members
    this.before("CREATE", "HabitMembers", async (req) => {
      const { habit_ID, user_ID } = req.data;

      if (!habit_ID || !user_ID) {
        return req.reject(400, "Habit and user are required");
      }

      const existingMember = await SELECT.one
        .from("habitSync.HabitMember")
        .where({
          habit_ID,
          user_ID,
        });

      if (existingMember) {
        return req.reject(409, "User is already a member of this habit");
      }

      const members = await SELECT.from("habitSync.HabitMember").where({
        habit_ID,
      });

      if (members.length >= 2) {
        return req.reject(409, "A habit can have maximum 2 members");
      }
    });

    // Validate invitation creation
    this.before("CREATE", "Invitations", async (req) => {
      const { habit_ID, token, status } = req.data;

      if (!habit_ID) {
        return req.reject(400, "Habit is required");
      }

      const habit = await SELECT.one
        .from("habitSync.Habit")
        .where({ ID: habit_ID });

      if (!habit) {
        return req.reject(404, "Habit not found");
      }

      if (!token) {
        return req.reject(400, "Invitation token is required");
      }

      const existingInvitation = await SELECT.one
        .from("habitSync.Invitation")
        .where({ token });

      if (existingInvitation) {
        return req.reject(409, "Invitation token already exists");
      }

      req.data.status = status || "PENDING";
      req.data.createdAt = new Date().toISOString();
    });

    // invitation handler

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

      if (invitation.status !== "PENDING") {
        return req.reject(409, "Invitation has already been used");
      }

      const createdAt = new Date(invitation.createdAt);
      const now = new Date();

      const ageInDays = (now - createdAt) / (1000 * 60 * 60 * 24);

      if (ageInDays > 7) {
        return req.reject(410, "Invitation has expired");
      }

      const username = req.user.id;

      if (!username || username === "anonymous") {
        return req.reject(
          401,
          "A logged-in user is required to accept an invitation",
        );
      }

      const user = await SELECT.one
        .from("habitSync.User")
        .where({ email: `${username}@example.com` });

      if (!user) {
        return req.reject(400, "Application user not found");
      }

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

// Habit completion logic
this.on("habitCompletion", async (req) => {

  const {habit_ID,user_ID} = req.data;

  //checking the user has already completed the habit today
  const date = new Date()

  const completion = await SELECT.one
        .from("habitSync.Completion")
        .where({ habit_ID,user_ID,date });

        if(!completion){
          // create a new data
        }

        else {
          //delete the current completion data
        }
})

    

    return super.init();
  }
};
