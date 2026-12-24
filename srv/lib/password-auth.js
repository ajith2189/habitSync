const cds = require("@sap/cds");
const path = require("path");
const { verifyPassword } = require("./passwords");
const { readToken } = require("./sessions");

const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{1,29}$/;

const emailFor = (username) => `${username}@example.com`;

async function findUser(username) {
    return SELECT.one.from("habitSync.User").where({ email: emailFor(username) });
}

// Resolves the username for a valid Authorization header, or null.
async function authenticate(header) {
    if (/^bearer /i.test(header)) {
        const payload = readToken(header.slice(7).trim());
        if (!payload) return null;
        const user = await findUser(payload.u);
        if (!user || !user.passwordSalt || payload.v !== user.passwordSalt.slice(0, 8)) return null;
        return payload.u;
    }
    if (/^basic /i.test(header)) {
        const decoded = Buffer.from(header.slice(6).trim(), "base64").toString();
        const i = decoded.indexOf(":");
        if (i < 0) return null;
        const username = decoded.slice(0, i).toLowerCase();
        if (!USERNAME_RE.test(username)) return null;
        const user = await findUser(username);
        if (!user || !(await verifyPassword(decoded.slice(i + 1), user.passwordHash, user.passwordSalt))) return null;
        return username;
    }
    return null;
}

// CAP auth factory. Tests keep CAP's mocked auth so the service tests stay
// independent of passwords; everything else uses real credentials.
module.exports = function passwordAuth(options) {
    const mock = process.env.HABITSYNC_MOCK_AUTH;
    if (mock === "true" || (process.env.NODE_ENV === "test" && mock !== "false")) {
        return require(path.join(cds.home, "lib/srv/middlewares/auth/basic-auth"))(options);
    }

    return async function passwordAuthMiddleware(req, res, next) {
        const header = req.headers.authorization;
        if (!header) return next(); // anonymous: @requires answers 401
        let username;
        try {
            username = await authenticate(header);
        } catch (err) {
            return next(err);
        }
        if (!username) return res.sendStatus(401); // no WWW-Authenticate: avoids the browser's native dialog
        const user = new cds.User({ id: username });
        cds.context.user = req.user = user;
        next();
    };
};

module.exports.USERNAME_RE = USERNAME_RE;
module.exports.authenticate = authenticate;
module.exports.findUser = findUser;
module.exports.emailFor = emailFor;
