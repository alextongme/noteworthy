// Login attempts are limited per IP. In its own file because every test
// request comes from 127.0.0.1, and the limit lasts for the whole process.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, client } = require("./helpers");
const { createLoginLimit, ipKey, LOGIN_ATTEMPTS } = require("../server/middlewares/loginLimit");

let ctx;
before(async () => {
    ctx = await startApp();
});
after(async () => {
    await ctx.close();
});

test(`the login after ${LOGIN_ATTEMPTS} attempts gets a 429`, async () => {
    await client(ctx.baseUrl).post("/api/auth/register", { email: "limit@example.com", password: "secret123" });
    const api = client(ctx.baseUrl);

    for (let i = 0; i < LOGIN_ATTEMPTS; i++) {
        const res = await api.post("/api/auth/login", { email: "limit@example.com", password: "wrong-one" });
        assert.equal(res.status, 400, `attempt ${i + 1}`);
    }

    const refused = await api.post("/api/auth/login", { email: "limit@example.com", password: "secret123" });
    assert.equal(refused.status, 429, "even the right password waits");
    assert.deepEqual(refused.body, { error: "Too many login attempts. Please try again in a few minutes." });

    assert.equal((await api.post("/api/auth/register", { email: "other@example.com", password: "secret123" })).status, 201,
        "signing up has its own, separate limit");
});

test("the limit is per IP and lifts when the window passes", () => {
    let clock = 0;
    const limit = createLoginLimit({ perIp: 2, windowMs: 1000, now: () => clock });

    const attempt = (ip) => {
        let status = 200;
        const res = { status(code) { status = code; return this; }, json() { return this; } };
        limit({ ip }, res, () => {});
        return status;
    };

    assert.equal(attempt("a"), 200);
    assert.equal(attempt("a"), 200);
    assert.equal(attempt("a"), 429);
    assert.equal(attempt("b"), 200, "another IP is not locked out");

    clock = 1001;
    assert.equal(attempt("a"), 200, "a later window is allowed again");
});

test("an IPv6 /64 counts as one address, and an IPv4-mapped address as its IPv4", () => {
    assert.equal(ipKey("1.2.3.4"), "1.2.3.4");
    assert.equal(ipKey("::ffff:1.2.3.4"), "1.2.3.4");
    assert.equal(ipKey("2001:db8:1:2::1"), "2001:db8:1:2::/64");
    assert.equal(ipKey("2001:0DB8:0001:0002:ffff:0:0:9"), "2001:db8:1:2::/64");
    assert.equal(ipKey("2001:db8::1"), "2001:db8:0:0::/64");
    assert.equal(ipKey("1::3:4:5:6:1.2.3.4"), "1:0:3:4::/64");
    assert.equal(ipKey("fe80::1%en0"), "fe80:0:0:0::/64");
    assert.notEqual(ipKey("2001:db8:1:3::1"), ipKey("2001:db8:1:2::1"));
    assert.equal(ipKey(undefined), "undefined");
});

test("many IPs at once don't add up to a total", () => {
    const limit = createLoginLimit({ perIp: 1 });
    const allowed = Array.from({ length: 1000 }, (_, i) => {
        let refused = false;
        limit({ ip: `10.0.${i >> 8}.${i & 255}` }, { status() { refused = true; return this; }, json() { return this; } }, () => {});
        return !refused;
    });
    assert.ok(allowed.every(Boolean));
});
