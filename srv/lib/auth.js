const cds = require("@sap/cds");
const { SELECT } = cds.ql;

async function getCurrentUser(req) {
    const username = req.user?.id;

    if (!username || username === "anonymous") {
        return req.reject(401, "Login required");
    }

    const user = await SELECT.one
        .from("habitSync.User")
        .where({
            email: `${username}@example.com`
        });

    if (!user) {
        return req.reject(400, "Application user not found");
    }

    return user;
}

module.exports = {
    getCurrentUser
};