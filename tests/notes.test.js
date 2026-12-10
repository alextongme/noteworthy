const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, signUp } = require("./helpers");

let ctx;
let api;
let user;
before(async () => {
    ctx = await startApp();
    ({ api, user } = await signUp(ctx.baseUrl, "writer@example.com"));
});
after(async () => {
    await ctx.close();
});

test("a new note goes into the default notebook when none is given", async () => {
    const res = await api.post("/api/notes", { note: { title: "Groceries", body: "<p>eggs</p>" } });

    assert.equal(res.status, 201);
    assert.equal(res.body.title, "Groceries");
    assert.equal(res.body.body, "<p>eggs</p>");
    assert.equal(res.body.notebook.id, user.default_notebook_id);
    assert.deepEqual(res.body.tags, []);
});

test("notes are listed newest first, keyed by id", async () => {
    const older = (await api.post("/api/notes", { note: { title: "older" } })).body;
    const newer = (await api.post("/api/notes", { note: { title: "newer" } })).body;

    const res = await api.get("/api/notes");
    assert.equal(res.status, 200);
    assert.equal(res.body[newer.id].title, "newer");

    const ids = Object.values(res.body)
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        .map((note) => note.id);
    assert.ok(ids.indexOf(newer.id) < ids.indexOf(older.id));
});

test("saving a note updates its title and body (what autosave sends)", async () => {
    const note = (await api.post("/api/notes", { note: { title: "draft", body: "" } })).body;

    const res = await api.patch(`/api/notes/${note.id}`, {
        note: { id: note.id, title: "final", body: "<p>done</p>" },
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.title, "final");
    assert.equal(res.body.body, "<p>done</p>");
    assert.equal((await api.get(`/api/notes/${note.id}`)).body.title, "final");
});

test("a note can move to another of your notebooks", async () => {
    const note = (await api.post("/api/notes", { note: { title: "moving" } })).body;
    const notebook = (await api.post("/api/notebooks", { notebook: { name: "Archive" } })).body;

    const res = await api.patch(`/api/notes/${note.id}`, { note: { notebook: { id: notebook.id } } });

    assert.equal(res.status, 200);
    assert.equal(res.body.notebook.id, notebook.id);
    assert.ok((await api.get(`/api/notebooks/${notebook.id}`)).body.note_ids.includes(note.id));
});

test("a deleted note is gone", async () => {
    const note = (await api.post("/api/notes", { note: { title: "temporary" } })).body;

    const res = await api.delete(`/api/notes/${note.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.id, note.id);

    assert.equal((await api.get(`/api/notes/${note.id}`)).status, 404);
});

test("a note that does not exist is a 404, not a crash", async () => {
    assert.equal((await api.get("/api/notes/999999")).status, 404);
    assert.equal((await api.patch("/api/notes/999999", { note: { title: "x" } })).status, 404);
    assert.equal((await api.delete("/api/notes/999999")).status, 404);
});

test("notebooks can be created, renamed and deleted with their notes", async () => {
    const created = await api.post("/api/notebooks", { notebook: { name: "Recipes" } });
    assert.equal(created.status, 201);
    assert.deepEqual(created.body.note_ids, []);
    const id = created.body.id;

    const note = (await api.post("/api/notes", { note: { title: "Pancakes", notebook_id: id } })).body;
    assert.equal(note.notebook.id, id);

    const renamed = await api.patch(`/api/notebooks/${id}`, { notebook: { name: "Cooking" } });
    assert.equal(renamed.status, 200);
    assert.equal(renamed.body.name, "Cooking");

    const deleted = await api.delete(`/api/notebooks/${id}`);
    assert.equal(deleted.status, 200);
    assert.deepEqual(deleted.body.note_ids, [note.id], "returns the note ids so the page can drop them");

    assert.equal((await api.get(`/api/notebooks/${id}`)).status, 404);
    assert.equal((await api.get(`/api/notes/${note.id}`)).status, 404);
});

test("tags can be added to a note, listed, and removed", async () => {
    const note = (await api.post("/api/notes", { note: { title: "tagged" } })).body;

    const tag = await api.post("/api/tags", { tag: { name: "ideas", note_id: note.id } });
    assert.equal(tag.status, 201);
    assert.deepEqual(tag.body.note_ids, [note.id]);

    // The same name again reuses the tag instead of making a second one.
    const again = await api.post("/api/tags", { tag: { name: "ideas" } });
    assert.equal(again.body.id, tag.body.id);

    const withTag = (await api.get(`/api/notes/${note.id}`)).body;
    assert.deepEqual(withTag.tags.map((t) => t.name), ["ideas"]);

    const untagged = await api.delete(`/api/tags/${tag.body.id}`, { tag: { note_id: note.id } });
    assert.equal(untagged.status, 200);
    assert.deepEqual(untagged.body.note_ids, []);

    const deleted = await api.delete(`/api/tags/${tag.body.id}`);
    assert.equal(deleted.status, 200);
    assert.deepEqual(Object.keys((await api.get("/api/tags")).body), []);
});

test("the default notebook can be changed", async () => {
    const notebook = (await api.post("/api/notebooks", { notebook: { name: "Inbox" } })).body;

    assert.equal((await api.patch("/api/user", { default_notebook_id: notebook.id })).status, 200);

    const note = (await api.post("/api/notes", { note: { title: "lands in Inbox" } })).body;
    assert.equal(note.notebook.id, notebook.id);
});

test("an id that is not a whole number is a 404, not a 500", async () => {
    for (const id of ["abc", "1.5", "-1", "99999999999"]) {
        assert.equal((await api.get(`/api/notes/${id}`)).status, 404, `GET /api/notes/${id}`);
        assert.equal((await api.patch(`/api/notes/${id}`, { note: { title: "x" } })).status, 404);
        assert.equal((await api.delete(`/api/notes/${id}`)).status, 404);
        assert.equal((await api.get(`/api/notebooks/${id}`)).status, 404, `GET /api/notebooks/${id}`);
        assert.equal((await api.delete(`/api/tags/${id}`)).status, 404, `DELETE /api/tags/${id}`);
    }
});

test("a tag needs a name, and the name is trimmed", async () => {
    const note = (await api.post("/api/notes", { note: { title: "needs a tag" } })).body;

    assert.equal((await api.post("/api/tags", { tag: { name: "   ", note_id: note.id } })).status, 422);
    assert.equal((await api.post("/api/tags", { tag: { note_id: note.id } })).status, 422);

    const tag = await api.post("/api/tags", { tag: { name: "  trimmed  ", note_id: note.id } });
    assert.equal(tag.status, 201);
    assert.equal(tag.body.name, "trimmed");
});
