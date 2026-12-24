process.env.HABITSYNC_MOCK_AUTH = "false"; // exercise the real password middleware

const cds = require("@sap/cds");
const { hashPassword, verifyPassword, passwordProblem } = require("../srv/lib/passwords");
const { createToken, readToken, TTL_MS } = require("../srv/lib/sessions");
const { failures } = require("../srv/lib/auth-routes");

describe("passwords", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const { hash, salt } = await hashPassword("correct horse");
    expect(await verifyPassword("correct horse", hash, salt)).toBe(true);
    expect(await verifyPassword("wrong horse", hash, salt)).toBe(false);
  });

  it("salts every hash", async () => {
    const a = await hashPassword("same password");
    const b = await hashPassword("same password");
    expect(a.hash).not.toBe(b.hash);
    expect(a.salt).not.toBe(b.salt);
  });

  it("rejects missing hash data and non-strings", async () => {
    expect(await verifyPassword("x", null, null)).toBe(false);
    expect(await verifyPassword(undefined, "aa", "bb")).toBe(false);
  });

  it("enforces length limits", () => {
    expect(passwordProblem("short")).toMatch(/at least 8/);
    expect(passwordProblem("x".repeat(129))).toMatch(/at most 128/);
    expect(passwordProblem("long enough")).toBeNull();
    expect(passwordProblem(undefined)).toMatch(/required/);
  });
});

describe("sessions", () => {
  it("round-trips a token", () => {
    expect(readToken(createToken("bob", "abcd1234"))).toMatchObject({ u: "bob", v: "abcd1234" });
  });

  it("rejects a tampered token", () => {
    const [body, mac] = createToken("bob", "v").split(".");
    const forged = Buffer.from(JSON.stringify({ u: "alice", v: "v", exp: Date.now() + 1e9 })).toString("base64url");
    expect(readToken(`${forged}.${mac}`)).toBeNull();
    expect(readToken(`${body}.x${mac.slice(1)}`)).toBeNull();
    expect(readToken("garbage")).toBeNull();
  });

  it("rejects an expired token", () => {
    const token = createToken("bob", "v", Date.now() - TTL_MS - 1000);
    expect(readToken(token)).toBeNull();
  });
});

describe("password auth over HTTP", () => {
  const { POST, GET, expect: chai } = cds.test(__dirname + "/..");
  const ok = { validateStatus: () => true };
  const bearer = (token) => ({ headers: { Authorization: `Bearer ${token}` }, validateStatus: () => true });

  beforeEach(() => failures.clear());

  it("registers, then reads only its own data with the token", async () => {
    const reg = await POST("/auth/register", { username: "Dana", password: "swordfish1" }, ok);
    expect(reg.status).toBe(201);
    expect(reg.data.username).toBe("dana");
    expect(reg.data.token).toBeTruthy();

    const me = await GET("/odata/v4/catalog/Users", bearer(reg.data.token));
    expect(me.status).toBe(200);
    expect(me.data.value.map((u) => u.email)).toEqual(["dana@example.com"]);
  });

  it("never exposes password fields through the service", async () => {
    const reg = await POST("/auth/register", { username: "erin", password: "swordfish1" }, ok);
    const me = await GET("/odata/v4/catalog/Users", bearer(reg.data.token));
    expect(JSON.stringify(me.data)).not.toMatch(/passwordHash|passwordSalt/);
    const probe = await GET("/odata/v4/catalog/Users?$select=passwordHash", bearer(reg.data.token));
    expect(probe.status).toBeGreaterThanOrEqual(400);
  });

  it("rejects duplicate usernames and weak input", async () => {
    await POST("/auth/register", { username: "frank", password: "swordfish1" }, ok);
    expect((await POST("/auth/register", { username: "frank", password: "swordfish1" }, ok)).status).toBe(409);
    expect((await POST("/auth/register", { username: "gina", password: "short" }, ok)).status).toBe(400);
    expect((await POST("/auth/register", { username: "o'brien", password: "swordfish1" }, ok)).status).toBe(400);
  });

  it("logs in with the right password only", async () => {
    await POST("/auth/register", { username: "hank", password: "swordfish1" }, ok);
    expect((await POST("/auth/login", { username: "hank", password: "swordfish1" }, ok)).status).toBe(200);
    expect((await POST("/auth/login", { username: "hank", password: "nope nope" }, ok)).status).toBe(401);
    expect((await POST("/auth/login", { username: "ghost", password: "swordfish1" }, ok)).status).toBe(401);
  });

  it("accepts Basic auth with the real password and rejects an empty one", async () => {
    await POST("/auth/register", { username: "ivy", password: "swordfish1" }, ok);
    const basic = (pw) => ({
      headers: { Authorization: `Basic ${Buffer.from(`ivy:${pw}`).toString("base64")}` },
      validateStatus: () => true,
    });
    expect((await GET("/odata/v4/catalog/Users", basic("swordfish1"))).status).toBe(200);
    expect((await GET("/odata/v4/catalog/Users", basic(""))).status).toBe(401);
  });

  it("answers 401 without credentials and for a forged token", async () => {
    expect((await GET("/odata/v4/catalog/Users", ok)).status).toBe(401);
    expect((await GET("/odata/v4/catalog/Users", bearer("a.b"))).status).toBe(401);
  });

  it("lets a legacy account without a password claim one, once", async () => {
    await INSERT.into("habitSync.User").entries({ ID: cds.utils.uuid(), name: "Old", email: "olduser@example.com" });
    const login = await POST("/auth/login", { username: "olduser", password: "whatever1" }, ok);
    expect(login.status).toBe(409);
    expect(login.data.code).toBe("NEEDS_PASSWORD");

    const claim = await POST("/auth/set-password", { username: "olduser", password: "brand-new-pw" }, ok);
    expect(claim.status).toBe(200);
    expect((await POST("/auth/login", { username: "olduser", password: "brand-new-pw" }, ok)).status).toBe(200);

    const again = await POST("/auth/set-password", { username: "olduser", password: "hijack-attempt" }, ok);
    expect(again.status).toBe(403);
  });

  it("changes the password, ends old sessions and keeps the new one", async () => {
    const reg = await POST("/auth/register", { username: "kim", password: "swordfish1" }, ok);
    const old = reg.data.token;

    const wrong = await POST("/auth/change-password", { currentPassword: "nope-nope", newPassword: "another-pass1" }, bearer(old));
    expect(wrong.status).toBe(403);
    const weak = await POST("/auth/change-password", { currentPassword: "swordfish1", newPassword: "short" }, bearer(old));
    expect(weak.status).toBe(400);
    const anon = await POST("/auth/change-password", { currentPassword: "swordfish1", newPassword: "another-pass1" }, ok);
    expect(anon.status).toBe(401);

    const changed = await POST("/auth/change-password", { currentPassword: "swordfish1", newPassword: "another-pass1" }, bearer(old));
    expect(changed.status).toBe(200);
    expect((await GET("/odata/v4/catalog/Users", bearer(old))).status).toBe(401);
    expect((await GET("/odata/v4/catalog/Users", bearer(changed.data.token))).status).toBe(200);
    expect((await POST("/auth/login", { username: "kim", password: "swordfish1" }, ok)).status).toBe(401);
    expect((await POST("/auth/login", { username: "kim", password: "another-pass1" }, ok)).status).toBe(200);
  });

  it("throttles repeated failures", async () => {
    await POST("/auth/register", { username: "jack", password: "swordfish1" }, ok);
    let last;
    for (let i = 0; i < 11; i++) last = await POST("/auth/login", { username: "jack", password: "wrong-pass" }, ok);
    expect(last.status).toBe(429);
    chai(last.data.error).to.match(/too many/i);
  });
});
