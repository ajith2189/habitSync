const cds = require("@sap/cds");
const { hashPassword, verifyPassword, passwordProblem } = require("./passwords");
const { createToken } = require("./sessions");
const { USERNAME_RE, findUser, emailFor, authenticate } = require("./password-auth");

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;
const failures = new Map();

function limited(key, now = Date.now()) {
    const entry = failures.get(key);
    if (!entry || entry.reset < now) return false;
    return entry.count >= MAX_FAILURES;
}

function recordFailure(key, now = Date.now()) {
    const entry = failures.get(key);
    if (!entry || entry.reset < now) failures.set(key, { count: 1, reset: now + WINDOW_MS });
    else entry.count++;
}

const clearFailures = (key) => failures.delete(key);

function session(user, username) {
    return { token: createToken(username, user.passwordSalt.slice(0, 8)), username, name: user.name };
}

function register(app) {
    const express = require("express");
    const router = express.Router();
    router.use(express.json({ limit: "2kb" }));

    // Common input check. Returns the normalised username or sends 400.
    function readCredentials(req, res) {
        const username = String(req.body?.username ?? "").trim().toLowerCase();
        const password = req.body?.password;
        if (!USERNAME_RE.test(username)) {
            res.status(400).json({ error: "Use 2-30 letters, numbers, dots, dashes or underscores (no spaces)." });
            return null;
        }
        const problem = passwordProblem(password);
        if (problem) {
            res.status(400).json({ error: problem });
            return null;
        }
        return { username, password };
    }

    const throttleKey = (req, username) => `${req.ip}|${username}`;

    router.post("/register", async (req, res, next) => {
        try {
            const creds = readCredentials(req, res);
            if (!creds) return;
            const { username, password } = creds;
            const key = `register|${req.ip}`;
            if (limited(key)) return res.status(429).json({ error: "Too many attempts. Try again later." });

            const existing = await findUser(username);
            if (existing) {
                recordFailure(key);
                // A legacy account without a password can be claimed through /set-password.
                return res.status(409).json({
                    error: "That username is taken.",
                    code: existing.passwordHash ? "TAKEN" : "NEEDS_PASSWORD",
                });
            }
            const { hash, salt } = await hashPassword(password);
            const name = username.charAt(0).toUpperCase() + username.slice(1);
            const user = { ID: cds.utils.uuid(), name, email: emailFor(username), passwordHash: hash, passwordSalt: salt };
            await INSERT.into("habitSync.User").entries(user);
            res.status(201).json(session(user, username));
        } catch (err) {
            next(err);
        }
    });

    router.post("/login", async (req, res, next) => {
        try {
            const username = String(req.body?.username ?? "").trim().toLowerCase();
            const password = req.body?.password;
            const key = throttleKey(req, username);
            if (limited(key)) return res.status(429).json({ error: "Too many attempts. Try again later." });

            const user = USERNAME_RE.test(username) ? await findUser(username) : null;
            if (user && !user.passwordHash) {
                return res.status(409).json({ error: "Choose a password for this account.", code: "NEEDS_PASSWORD" });
            }
            // Always run scrypt so unknown users and wrong passwords cost the same.
            const ok = await verifyPassword(password, user?.passwordHash ?? "00", user?.passwordSalt ?? "00");
            if (!user || !ok) {
                recordFailure(key);
                return res.status(401).json({ error: "Wrong username or password." });
            }
            clearFailures(key);
            res.json(session(user, username));
        } catch (err) {
            next(err);
        }
    });

    // First sign-in after password auth was introduced: an account created
    // before passwords existed has none yet, and its owner sets one here.
    router.post("/set-password", async (req, res, next) => {
        try {
            const creds = readCredentials(req, res);
            if (!creds) return;
            const { username, password } = creds;
            const key = throttleKey(req, username);
            if (limited(key)) return res.status(429).json({ error: "Too many attempts. Try again later." });

            const user = await findUser(username);
            if (!user || user.passwordHash) {
                recordFailure(key);
                return res.status(403).json({ error: "This account cannot be claimed." });
            }
            const { hash, salt } = await hashPassword(password);
            await UPDATE("habitSync.User").set({ passwordHash: hash, passwordSalt: salt }).where({ ID: user.ID, passwordHash: null });
            res.json(session({ ...user, passwordSalt: salt }, username));
        } catch (err) {
            next(err);
        }
    });

    // Signed-in users change their own password. The new salt invalidates every
    // older token, so the response carries a fresh session for this device.
    router.post("/change-password", async (req, res, next) => {
        try {
            const header = req.headers.authorization;
            const username = header ? await authenticate(header) : null;
            if (!username) return res.status(401).json({ error: "Please sign in again." });

            const { currentPassword, newPassword } = req.body ?? {};
            const problem = passwordProblem(newPassword);
            if (problem) return res.status(400).json({ error: problem });

            const key = throttleKey(req, username);
            if (limited(key)) return res.status(429).json({ error: "Too many attempts. Try again later." });

            const user = await findUser(username);
            if (!(await verifyPassword(currentPassword, user.passwordHash, user.passwordSalt))) {
                recordFailure(key);
                return res.status(403).json({ error: "Your current password is wrong." });
            }
            const { hash, salt } = await hashPassword(newPassword);
            await UPDATE("habitSync.User").set({ passwordHash: hash, passwordSalt: salt }).where({ ID: user.ID });
            clearFailures(key);
            res.json(session({ ...user, passwordSalt: salt }, username));
        } catch (err) {
            next(err);
        }
    });

    app.use("/auth", router);
}

module.exports = { register, limited, recordFailure, failures, MAX_FAILURES };
