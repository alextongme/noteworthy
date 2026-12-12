// Sign-ups are limited per IP. In its own file because every test request
// comes from 127.0.0.1, and the limit lasts for the whole process.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, client } = require("./helpers");
const { createSignupLimit, SIGNUP_ATTEMPTS } = require("../server/middlewares/loginLimit");

let ctx;
before(async () => {
    ctx = await startApp();
});
after(async () => {
    await ctx.close();
});

test(`the sign-up after ${SIGNUP_ATTEMPTS} from one IP gets a 429, and a later window is allowed`, async () => {
    for (let i = 0; i < SIGNUP_ATTEMPTS; i++) {
        const res = await client(ctx.baseUrl).post("/api/auth/register", { email: `many${i}@example.com`, password: "secret123" });
        assert.equal(res.status, 201, `sign-up ${i + 1}`);
    }

    const refused = await client(ctx.baseUrl).post("/api/auth/register", { email: "one-more@example.com", password: "secret123" });
    assert.equal(refused.status, 429);
    assert.deepEqual(refused.body, { error: "Too many sign-ups from this network. Please try again later." });
    const { rows } = await ctx.db.query("SELECT 1 FROM users WHERE email = $1", ["one-more@example.com"]);
    assert.equal(rows.length, 0, "a refused sign-up writes nothing");

    let clock = 0;
    const limit = createSignupLimit({ perIp: 1, windowMs: 1000, now: () => clock });
    const attempt = (ip) => {
        let status = 200;
        limit({ ip }, { status(code) { status = code; return this; }, json() { return this; } }, () => {});
        return status;
    };
    assert.equal(attempt("a"), 200);
    assert.equal(attempt("a"), 429);
    assert.equal(attempt("b"), 200, "another IP is not locked out");
    clock = 1001;
    assert.equal(attempt("a"), 200, "a later window is allowed again");
});
