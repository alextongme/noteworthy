// The three lists the app loads on start each take one database query, not
// one or two per item, and answer in the same shape as before.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, signUp } = require("./helpers");

let ctx;
let api;
let queries = 0;
before(async () => {
    ctx = await startApp();
    ({ api } = await signUp(ctx.baseUrl, "busy@example.com"));

    const db = require.cache[require.resolve("../server/db")].exports;
    const query = db.query;
    db.query = (...args) => {
        queries += 1;
        return query(...args);
    };

    const second = (await api.post("/api/notebooks", { notebook: { name: "Second" } })).body;
    for (let i = 0; i < 20; i += 1) {
        const note = (await api.post("/api/notes", {
            note: { title: `note ${i}`, body: `<p>${i}</p>`, notebook_id: i % 2 ? second.id : undefined },
        })).body;
        await api.post("/api/tags", { tag: { name: "all", note_id: note.id } });
        if (i % 3 === 0) await api.post("/api/tags", { tag: { name: "thirds", note_id: note.id } });
    }
});
after(async () => {
    await ctx.close();
});

async function countQueries(url) {
    queries = 0;
    const res = await api.get(url);
    assert.equal(res.status, 200);
    return { count: queries, body: res.body };
}

test("listing 21 notes takes one query after the login check", async () => {
    const { count, body } = await countQueries("/api/notes");

    assert.equal(Object.keys(body).length, 21);
    assert.equal(count, 2);
});

test("listing notebooks and tags takes one query each after the login check", async () => {
    assert.equal((await countQueries("/api/notebooks")).count, 2);
    assert.equal((await countQueries("/api/tags")).count, 2);
});

test("a listed note has the same fields as before, with its notebook and tags", async () => {
    const notes = (await api.get("/api/notes")).body;
    const note = Object.values(notes).find((n) => n.title === "note 0");

    assert.deepEqual(Object.keys(note).sort(),
        ["body", "created_at", "id", "notebook", "notebook_id", "tags", "title", "updated_at", "user_ids"]);
    assert.deepEqual(Object.keys(note.notebook).sort(), ["id", "name"]);
    assert.equal(note.notebook.id, note.notebook_id);
    assert.equal(typeof note.user_ids[0], "number");
    assert.deepEqual(note.tags.map((t) => t.name).sort(), ["all", "thirds"]);
    assert.deepEqual(Object.keys(note.tags[0]).sort(), ["author_id", "created_at", "id", "name", "updated_at"]);
    assert.ok(!Number.isNaN(Date.parse(note.updated_at)));

    const untagged = (await api.post("/api/notes", { note: { title: "bare" } })).body;
    assert.deepEqual(untagged.tags, []);
    assert.deepEqual((await api.get(`/api/notes/${untagged.id}`)).body, untagged);
});

test("a listed notebook and tag have the same fields as before", async () => {
    const notebooks = Object.values((await api.get("/api/notebooks")).body);
    const second = notebooks.find((nb) => nb.name === "Second");

    assert.deepEqual(Object.keys(second).sort(), ["cover_at", "created_at", "id", "name", "note_ids", "updated_at", "user_ids"]);
    assert.equal(second.note_ids.length, 10);
    assert.ok(second.note_ids.every((id) => typeof id === "number"));

    const empty = (await api.post("/api/notebooks", { notebook: { name: "Empty" } })).body;
    assert.deepEqual(empty.note_ids, []);

    const tags = Object.values((await api.get("/api/tags")).body);
    const thirds = tags.find((t) => t.name === "thirds");
    assert.deepEqual(Object.keys(thirds).sort(), ["author_id", "cover_at", "created_at", "id", "name", "note_ids", "updated_at"]);
    assert.equal(thirds.note_ids.length, 7);
});
