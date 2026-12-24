const crypto = require("crypto");

const TTL_MS = 30 * 24 * 60 * 60 * 1000;

let warned = false;
function secret() {
    if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
    if (!secret.fallback) {
        secret.fallback = crypto.randomBytes(32).toString("hex");
        if (!warned && process.env.NODE_ENV === "production") {
            warned = true;
            console.warn("SESSION_SECRET is not set: sessions will end on every restart");
        }
    }
    return secret.fallback;
}

function sign(body) {
    return crypto.createHmac("sha256", secret()).update(body).digest("base64url");
}

// `v` ties a token to the user's current password salt, so changing the
// password invalidates every older token.
function createToken(username, version, now = Date.now()) {
    const body = Buffer.from(JSON.stringify({ u: username, v: version, exp: now + TTL_MS })).toString("base64url");
    return `${body}.${sign(body)}`;
}

function readToken(token, now = Date.now()) {
    if (typeof token !== "string") return null;
    const [body, mac] = token.split(".");
    if (!body || !mac) return null;
    const expected = Buffer.from(sign(body));
    const given = Buffer.from(mac);
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
    try {
        const payload = JSON.parse(Buffer.from(body, "base64url").toString());
        if (typeof payload.u !== "string" || payload.exp < now) return null;
        return payload;
    } catch {
        return null;
    }
}

module.exports = { createToken, readToken, TTL_MS };
