// Security basics from the 2026-12-10 audit: headers, no database errors sent
// to the browser, and logins that expire.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { sign, decode } = require("jsonwebtoken");
const { startApp, client, signUp } = require("./helpers");

let ctx;
before(async () => {
    ctx = await startApp();
});
after(async () => {
    await ctx.close();
});

const DAY = 24 * 60 * 60;

test("every response carries the security headers, and no X-Powered-By", async () => {
    const res = await client(ctx.baseUrl).get("/api/auth/session");

    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "DENY");
    assert.equal(res.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.match(res.headers.get("content-security-policy"), /frame-ancestors 'none'/);
    assert.match(res.headers.get("content-security-policy"),
        /(^|; )script-src 'self' https:\/\/kit\.fontawesome\.com https:\/\/ka-f\.fontawesome\.com(;|$)/);
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.equal(res.headers.get("strict-transport-security"), null, "no HSTS outside production");
});

test("in production: HSTS, and the login cookie is Secure", async (t) => {
    process.env.NODE_ENV = "production";
    t.after(() => { process.env.NODE_ENV = "test"; });

    await client(ctx.baseUrl).post("/api/auth/register", { email: "prod@example.com", password: "secret123" });
    const res = await fetch(ctx.baseUrl + "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "prod@example.com", password: "secret123" }),
    });

    assert.equal(res.status, 200);
    assert.match(res.headers.get("strict-transport-security"), /max-age=\d+/);
    assert.match(res.headers.get("set-cookie"), /;\s*Secure/i);
});

test("a database error never reaches the browser", async () => {
    const { api } = await signUp(ctx.baseUrl, "long@example.com");
    const res = await api.post("/api/notebooks", { name: "x".repeat(300) });

    assert.equal(res.status, 422);
    assert.deepEqual(res.body, { error: "That's too long." });
});

test("a login token expires after 7 days", async () => {
    await client(ctx.baseUrl).post("/api/auth/register", { email: "exp@example.com", password: "secret123" });
    const api = client(ctx.baseUrl);
    await api.post("/api/auth/login", { email: "exp@example.com", password: "secret123" });

    const token = decode(api.cookie().replace(/^token=/, ""));
    assert.equal(token.exp - token.iat, 7 * DAY);
});

test("an old token with no expiry is refused once it is over 7 days old", async () => {
    const { user } = await signUp(ctx.baseUrl, "old-token@example.com");
    const now = Math.floor(Date.now() / 1000);

    const fresh = sign({ id: user.id, iat: now - 6 * DAY }, process.env.JWT_SECRET);
    assert.equal((await client(ctx.baseUrl, `token=${fresh}`).get("/api/auth/session")).status, 200);

    const stale = sign({ id: user.id, iat: now - 8 * DAY }, process.env.JWT_SECRET);
    assert.equal((await client(ctx.baseUrl, `token=${stale}`).get("/api/auth/session")).status, 401);
});
