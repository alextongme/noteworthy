// The move to Vercel: the warm-up route the alextong.me /work card calls, the
// redirect the old Render host turns on with REDIRECT_TO, JSON-only bodies,
// and vercel.json's headers matching the ones Express sets.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, signUp } = require("./helpers");
const { CSP } = require("../server/middlewares/securityHeaders");
const vercelConfig = require("../vercel.json");

let ctx;
before(async () => {
    ctx = await startApp();
});
after(async () => {
    await ctx.close();
});

function get(url) {
    return fetch(ctx.baseUrl + url, { redirect: "manual", signal: AbortSignal.timeout(10000) });
}

test("GET /api/warm runs one query and answers ok, never cached", async () => {
    const realQuery = ctx.db.query;
    let queries = 0;
    ctx.db.query = (...args) => {
        queries += 1;
        return realQuery.apply(ctx.db, args);
    };

    try {
        const res = await get("/api/warm");
        assert.equal(res.status, 200);
        assert.equal(await res.text(), "ok");
        assert.equal(res.headers.get("cache-control"), "no-store");
        assert.equal(queries, 1);
    } finally {
        ctx.db.query = realQuery;
    }
});

test("GET /api/warm answers 503 when the database is down", async () => {
    const realQuery = ctx.db.query;
    ctx.db.query = async () => { throw new Error("connection refused"); };

    try {
        const res = await get("/api/warm");
        assert.equal(res.status, 503);
        assert.equal(res.headers.get("cache-control"), "no-store");
    } finally {
        ctx.db.query = realQuery;
    }
});

test("without REDIRECT_TO, pages are not redirected", async () => {
    delete process.env.REDIRECT_TO;
    const res = await get("/notes/5");
    assert.notEqual(res.status, 301);
    assert.equal(res.headers.get("location"), null);
});

test("with REDIRECT_TO, a page visit gets a 301 to the same path there", async (t) => {
    process.env.REDIRECT_TO = "https://noteworthy.alextong.me/";
    t.after(() => { delete process.env.REDIRECT_TO; });

    for (const url of ["/", "/login", "/notes/5?tag=work"]) {
        const res = await get(url);
        assert.equal(res.status, 301, url);
        assert.equal(res.headers.get("location"), "https://noteworthy.alextong.me" + url, url);
    }
    const head = await fetch(ctx.baseUrl + "/", { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(10000) });
    assert.equal(head.status, 301, "HEAD /");
});

test("with REDIRECT_TO, /api and /healthz are never redirected", async (t) => {
    process.env.REDIRECT_TO = "https://noteworthy.alextong.me";
    t.after(() => { delete process.env.REDIRECT_TO; });

    const notes = await get("/api/notes");
    assert.equal(notes.status, 401, "/api/notes still answers, logged out");

    const warm = await get("/api/warm");
    assert.equal(warm.status, 200);

    const health = await get("/healthz");
    assert.equal(health.status, 200);
    assert.equal(await health.text(), "ok");
});

test("a form-encoded body is ignored, so a form on another site can't create anything", async () => {
    const { api } = await signUp(ctx.baseUrl, "form@example.com");

    const res = await fetch(ctx.baseUrl + "/api/notebooks", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: api.cookie() },
        body: "name=Evil",
        signal: AbortSignal.timeout(10000),
    });
    assert.notEqual(res.status, 201);

    const notebooks = await api.get("/api/notebooks");
    assert.ok(!Object.values(notebooks.body).some((nb) => nb.name === "Evil"));
});

test("vercel.json sends the same security headers as Express", () => {
    // vercel.json uses "routes" (headers are a key→value object on the rule),
    // not the "headers" list, because routes and headers can't be mixed.
    const all = vercelConfig.routes.find((rule) => rule.src === "/(.*)" && rule.headers);
    const header = (key) => all.headers[key];

    assert.equal(header("Content-Security-Policy"), CSP);
    assert.equal(header("X-Content-Type-Options"), "nosniff");
    assert.equal(header("X-Frame-Options"), "DENY");
    assert.equal(header("Referrer-Policy"), "strict-origin-when-cross-origin");
    assert.match(header("Strict-Transport-Security"), /^max-age=\d+$/);
});
