// server/database.sql runs on every deploy. It no longer fills an account
// with demo notes (each DEMO click copies server/demo/template.json instead):
// it keeps the old demo user so id 1 is never reused, and adds the guest
// column. Running it again must change nothing.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { startApp } = require("./helpers");
const template = require("../server/demo/template.json");

let ctx;
before(async () => {
    ctx = await startApp();
});
after(async () => {
    await ctx.close();
});

async function counts() {
    const { rows } = await ctx.db.query(`
        SELECT
            (SELECT count(*)::int FROM users) AS users,
            (SELECT count(*)::int FROM notebooks) AS notebooks,
            (SELECT count(*)::int FROM notes) AS notes,
            (SELECT count(*)::int FROM tags) AS tags
    `);
    return rows[0];
}

test("the seed keeps user 1 with no content and no usable password", async () => {
    assert.deepEqual(await counts(), { users: 1, notebooks: 0, notes: 0, tags: 0 });

    const { rows } = await ctx.db.query("SELECT id, email, password, is_guest FROM users");
    assert.deepEqual(rows, [{ id: 1, email: "demo@gmail.com", password: "!", is_guest: false }]);
});

test("running the seed again adds nothing", async () => {
    const schema = fs.readFileSync(path.join(__dirname, "..", "server", "database.sql"), "utf8");
    await ctx.db.exec(schema);

    assert.deepEqual(await counts(), { users: 1, notebooks: 0, notes: 0, tags: 0 });
});

test("the seed widens an old 50-character username column to 255", async () => {
    const width = async () => (await ctx.db.query(
        "SELECT character_maximum_length AS n FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'username'"
    )).rows[0].n;
    assert.equal(await width(), 255);

    await ctx.db.query("ALTER TABLE users ALTER COLUMN username TYPE VARCHAR(50)");
    const schema = fs.readFileSync(path.join(__dirname, "..", "server", "database.sql"), "utf8");
    await ctx.db.exec(schema);

    assert.equal(await width(), 255);
    assert.deepEqual(await counts(), { users: 1, notebooks: 0, notes: 0, tags: 0 });
});

test("the demo template's names line up", () => {
    const notebooks = template.notebooks.map((n) => n.name);
    const titles = template.notes.map((n) => n.title);

    assert.equal(new Set(notebooks).size, notebooks.length, "notebook names are unique");
    assert.equal(new Set(titles).size, titles.length, "note titles are unique");
    assert.equal(new Set(template.tags).size, template.tags.length, "tag names are unique");
    assert.ok(notebooks.includes(template.user.default_notebook));
    template.notes.forEach((n) => assert.ok(notebooks.includes(n.notebook), n.title));
    template.note_tags.forEach(([title, tag]) => {
        assert.ok(titles.includes(title), title);
        assert.ok(template.tags.includes(tag), tag);
    });
});
