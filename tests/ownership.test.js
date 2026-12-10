// Every user shares one database, and anyone can log in through the public
// DEMO button. These tests check that one user can never read or change
// another user's notes, notebooks or tags. A request for someone else's item
// gets the same 404 as an item that does not exist, so ids reveal nothing.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, signUp } = require("./helpers");

let ctx;
let alice;
let bob;
let aliceNote;
let aliceNotebook;
let aliceTag;

before(async () => {
    ctx = await startApp();
    alice = await signUp(ctx.baseUrl, "alice@example.com");
    bob = await signUp(ctx.baseUrl, "bob@example.com");

    aliceNotebook = (await alice.api.post("/api/notebooks", { notebook: { name: "Private" } })).body;
    aliceNote = (await alice.api.post("/api/notes", {
        note: { title: "Secret", body: "<p>for alice only</p>", notebook_id: aliceNotebook.id },
    })).body;
    aliceTag = (await alice.api.post("/api/tags", { tag: { name: "mine", note_id: aliceNote.id } })).body;
});
after(async () => {
    await ctx.close();
});

async function aliceStillHasHerNote() {
    const res = await alice.api.get(`/api/notes/${aliceNote.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.title, "Secret");
    assert.equal(res.body.body, "<p>for alice only</p>");
    assert.equal(res.body.notebook.id, aliceNotebook.id);
    return res.body;
}

test("lists only ever hold your own items", async () => {
    const notes = (await bob.api.get("/api/notes")).body;
    const notebooks = (await bob.api.get("/api/notebooks")).body;
    const tags = (await bob.api.get("/api/tags")).body;

    assert.equal(notes[aliceNote.id], undefined);
    assert.equal(notebooks[aliceNotebook.id], undefined);
    assert.equal(tags[aliceTag.id], undefined);
});

test("you cannot read someone else's note", async () => {
    const res = await bob.api.get(`/api/notes/${aliceNote.id}`);
    assert.equal(res.status, 404);
    assert.equal(JSON.stringify(res.body).includes("for alice only"), false);
});

test("you cannot edit someone else's note", async () => {
    const res = await bob.api.patch(`/api/notes/${aliceNote.id}`, { note: { title: "hacked" } });
    assert.equal(res.status, 404);
    assert.equal(JSON.stringify(res.body).includes("for alice only"), false);
    await aliceStillHasHerNote();
});

test("you cannot delete someone else's note", async () => {
    assert.equal((await bob.api.delete(`/api/notes/${aliceNote.id}`)).status, 404);
    await aliceStillHasHerNote();
});

test("you cannot read someone else's notebook", async () => {
    const res = await bob.api.get(`/api/notebooks/${aliceNotebook.id}`);
    assert.equal(res.status, 404);
    assert.equal(JSON.stringify(res.body).includes("Private"), false);
});

test("you cannot rename or delete someone else's notebook", async () => {
    const renamed = await bob.api.patch(`/api/notebooks/${aliceNotebook.id}`, { notebook: { name: "hacked" } });
    assert.equal(renamed.status, 404);

    const deleted = await bob.api.delete(`/api/notebooks/${aliceNotebook.id}`);
    assert.equal(deleted.status, 404);
    assert.equal(JSON.stringify(deleted.body).includes("Private"), false);

    const res = await alice.api.get(`/api/notebooks/${aliceNotebook.id}`);
    assert.equal(res.body.name, "Private");
    assert.deepEqual(res.body.note_ids, [aliceNote.id]);
});

test("you cannot put a note into someone else's notebook", async () => {
    const created = await bob.api.post("/api/notes", { note: { title: "intruder", notebook_id: aliceNotebook.id } });
    assert.equal(created.status, 404);

    const bobNote = (await bob.api.post("/api/notes", { note: { title: "bob's" } })).body;
    const moved = await bob.api.patch(`/api/notes/${bobNote.id}`, { note: { notebook: { id: aliceNotebook.id } } });
    assert.equal(moved.status, 404);

    const notebook = (await alice.api.get(`/api/notebooks/${aliceNotebook.id}`)).body;
    assert.deepEqual(notebook.note_ids, [aliceNote.id]);
});

test("you cannot make someone else's notebook your default", async () => {
    const res = await bob.api.patch("/api/user", { default_notebook_id: aliceNotebook.id });
    assert.equal(res.status, 404);

    const note = (await bob.api.post("/api/notes", { note: { title: "where does this go" } })).body;
    assert.equal(note.notebook.id, bob.user.default_notebook_id);
});

test("you cannot tag or untag someone else's note", async () => {
    const tagged = await bob.api.post("/api/tags", { tag: { name: "spam", note_id: aliceNote.id } });
    assert.equal(tagged.status, 404);

    const untagged = await bob.api.delete(`/api/tags/${aliceTag.id}`, { tag: { note_id: aliceNote.id } });
    assert.equal(untagged.status, 404);

    const deleted = await bob.api.delete(`/api/tags/${aliceTag.id}`);
    assert.equal(deleted.status, 404);

    const note = await aliceStillHasHerNote();
    assert.deepEqual(note.tags.map((t) => t.name), ["mine"]);
});
