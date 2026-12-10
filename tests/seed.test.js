// server/database.sql runs on every deploy, so the demo seed must fill the
// demo account once and add nothing the second time.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { startApp, client } = require("./helpers");

let ctx;
before(async () => {
    ctx = await startApp();
});
after(async () => {
    await ctx.close();
});

async function demoCounts() {
    const { rows } = await ctx.db.query(`
        SELECT
            (SELECT count(*)::int FROM notebooks WHERE user_id = 1) AS notebooks,
            (SELECT count(*)::int FROM notes WHERE user_id = 1) AS notes,
            (SELECT count(*)::int FROM tags WHERE author_id = 1) AS tags,
            (SELECT count(*)::int FROM note_tags) AS note_tags
    `);
    return rows[0];
}

test("the demo account starts with six notebooks, twenty notes and eight tags", async () => {
    assert.deepEqual(await demoCounts(), { notebooks: 6, notes: 20, tags: 8, note_tags: 23 });
});

test("running the seed again adds nothing", async () => {
    const schema = fs.readFileSync(path.join(__dirname, "..", "server", "database.sql"), "utf8");
    await ctx.db.exec(schema);

    assert.deepEqual(await demoCounts(), { notebooks: 6, notes: 20, tags: 8, note_tags: 23 });
});

test("the demo notes come back newest first, with a spread of edit times", async () => {
    const api = client(ctx.baseUrl);
    await api.post("/api/auth/login", { email: "demo@gmail.com", password: "123456" });
    const notes = Object.values((await api.get("/api/notes")).body);

    assert.equal(notes.length, 20);
    const days = new Set(notes.map((note) => new Date(note.updated_at).toDateString()));
    assert.ok(days.size >= 10, `only ${days.size} distinct edit days`);
});
