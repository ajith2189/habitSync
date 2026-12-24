const crypto = require("crypto");

// scrypt parameters: N=2^15 (~32 MiB, ~60 ms). Strong enough for a small app
// while staying light on a free 1 GB VM.
const KEYLEN = 64;
const OPTIONS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const MIN_LENGTH = 8;
const MAX_LENGTH = 128;

function scrypt(password, salt) {
    return new Promise((resolve, reject) => {
        crypto.scrypt(password, salt, KEYLEN, OPTIONS, (err, key) =>
            err ? reject(err) : resolve(key)
        );
    });
}

async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = (await scrypt(password, salt)).toString("hex");
    return { hash, salt };
}

async function verifyPassword(password, hash, salt) {
    if (typeof password !== "string" || !hash || !salt) return false;
    const expected = Buffer.from(hash, "hex");
    const actual = await scrypt(password, salt);
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function passwordProblem(password) {
    if (typeof password !== "string") return "Password is required";
    if (password.length < MIN_LENGTH) return `Password must be at least ${MIN_LENGTH} characters`;
    if (password.length > MAX_LENGTH) return `Password must be at most ${MAX_LENGTH} characters`;
    return null;
}

module.exports = { hashPassword, verifyPassword, passwordProblem, MIN_LENGTH };
