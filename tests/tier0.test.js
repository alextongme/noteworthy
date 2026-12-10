// Tier 0 of the 2026-12-10 audit: a request that used to crash the server, and
// the shared demo account, which every visitor could write into.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, client, clientAs } = require("./helpers");

let ctx;
before(async () => {
    ctx = await startApp();
});
after(async () => {
    await ctx.close();
});

test("an email sent as an array is refused, and the server keeps running", async () => {
    const api = client(ctx.baseUrl);

    const res = await api.post("/api/auth/register", { email: ["a@b.co"], password: "secret123" });
    assert.equal(res.status, 400);

    const login = await api.post("/api/auth/login", { email: ["a@b.co"], password: "secret123" });
    assert.equal(login.status, 400);

    // Before the fix, the register call above made Node exit.
    assert.equal((await api.get("/api/auth/session")).status, 401);
});

test("the shared demo account (user 1) can read but not write", async () => {
    // The seed no longer fills user 1, but the live database still has its
    // old notes, and old user-1 tokens never expire.
    await ctx.db.query(`
        WITH nb AS (INSERT INTO notebooks (user_id, name) VALUES (1, 'Getting Started') RETURNING id),
        n AS (INSERT INTO notes (user_id, notebook_id, title, body) SELECT 1, id, 'Welcome', '<p>hi</p>' FROM nb RETURNING id),
        t AS (INSERT INTO tags (author_id, name) VALUES (1, 'tutorial') RETURNING id)
        INSERT INTO note_tags (note_id, tag_id) SELECT n.id, t.id FROM n, t`);
    const demo = clientAs(ctx.baseUrl, 1);
    const notes = (await demo.get("/api/notes")).body;
    const notebooks = (await demo.get("/api/notebooks")).body;
    const tags = (await demo.get("/api/tags")).body;
    const note = Object.values(notes)[0];
    const notebook = Object.values(notebooks)[0];
    const tag = Object.values(tags)[0];

    const writes = [
        ["post", "/api/notes", { note: { title: "<img src=x onerror=alert(1)>" } }],
        ["patch", `/api/notes/${note.id}`, { note: { body: "<img src=x onerror=alert(1)>" } }],
        ["delete", `/api/notes/${note.id}`],
        ["post", "/api/notebooks", { notebook: { name: "spam" } }],
        ["patch", `/api/notebooks/${notebook.id}`, { notebook: { name: "spam" } }],
        ["delete", `/api/notebooks/${notebook.id}`],
        ["post", "/api/tags", { tag: { name: "spam", note_id: note.id } }],
        ["delete", `/api/tags/${tag.id}`],
        ["patch", "/api/user", { default_notebook_id: notebook.id }],
    ];
    for (const [method, url, body] of writes) {
        assert.equal((await demo[method](url, body)).status, 403, `${method.toUpperCase()} ${url}`);
    }

    assert.deepEqual((await demo.get("/api/notes")).body, notes);
    assert.deepEqual((await demo.get("/api/notebooks")).body, notebooks);
    assert.deepEqual((await demo.get("/api/tags")).body, tags);
});
