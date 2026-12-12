// The DEMO button: each click makes a guest with its own copy of the demo
// template, so no visitor sees (or runs) what another one wrote.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { startApp, client, clientAs, signUp } = require("./helpers");
const template = require("../server/demo/template.json");

let ctx;
before(async () => {
    ctx = await startApp();
});
after(async () => {
    await ctx.close();
});

// Every guest in this file comes from 127.0.0.1, which counts toward the limit.
let guestsMade = 0;

async function startGuest() {
    const api = client(ctx.baseUrl);
    const res = await api.post("/api/auth/guest");
    assert.equal(res.status, 201, JSON.stringify(res.body));
    guestsMade += 1;
    return { api, user: res.body };
}

async function contents(api) {
    return {
        notebooks: Object.values((await api.get("/api/notebooks")).body),
        notes: Object.values((await api.get("/api/notes")).body),
        tags: Object.values((await api.get("/api/tags")).body),
    };
}

test("DEMO makes a logged-in guest with a full copy of the template", async () => {
    const { api, user } = await startGuest();
    const { notebooks, notes, tags } = await contents(api);

    assert.equal(user.first_name, template.user.first_name);
    assert.equal(user.password, undefined);
    assert.equal(notebooks.length, template.notebooks.length);
    assert.equal(notes.length, template.notes.length);
    assert.equal(tags.length, template.tags.length);
    assert.equal(tags.reduce((sum, tag) => sum + tag.note_ids.length, 0), template.note_tags.length);

    const defaultNotebook = notebooks.find((nb) => nb.id === user.default_notebook_id);
    assert.equal(defaultNotebook.name, template.user.default_notebook);

    // A notebook with a cover in the template redirects to that demo photo
    for (const source of template.notebooks) {
        const notebook = notebooks.find((nb) => nb.name === source.name);
        assert.equal(Boolean(notebook.cover_at), Boolean(source.cover), source.name);
        const res = await fetch(`${ctx.baseUrl}/api/notebooks/${notebook.id}/cover`, {
            headers: { Cookie: api.cookie() },
            redirect: "manual",
        });
        if (source.cover) {
            assert.equal(res.status, 302, source.name);
            assert.equal(res.headers.get("location"), source.cover);
            assert.ok(require("fs").existsSync(require("path").join(__dirname, "..", "public", source.cover)), source.cover);
        } else {
            assert.equal(res.status, 404, source.name);
        }
    }

    const pancakes = notes.find((n) => n.title === "Sunday Pancakes");
    const source = template.notes.find((n) => n.title === "Sunday Pancakes");
    assert.equal(pancakes.body, source.body);
    assert.equal(pancakes.notebook.name, "Personal");
    assert.deepEqual(pancakes.tags.map((t) => t.name), ["recipes"]);

    const days = new Set(notes.map((note) => new Date(note.updated_at).toDateString()));
    assert.ok(days.size >= 10, `only ${days.size} distinct edit days`);
});

test("every copied row belongs to the guest, and New note works", async () => {
    const { api, user } = await startGuest();

    const { rows } = await ctx.db.query(`
        SELECT
            (SELECT count(*)::int FROM notes n JOIN notebooks nb ON nb.id = n.notebook_id
             WHERE n.user_id = $1 AND nb.user_id <> $1) AS notes_in_foreign_notebooks,
            (SELECT count(*)::int FROM note_tags nt JOIN notes n ON n.id = nt.note_id JOIN tags t ON t.id = nt.tag_id
             WHERE n.user_id = $1 AND t.author_id <> $1) AS foreign_tag_links,
            (SELECT is_guest FROM users WHERE id = $1) AS is_guest`, [user.id]);
    assert.deepEqual(rows[0], { notes_in_foreign_notebooks: 0, foreign_tag_links: 0, is_guest: true });

    const created = await api.post("/api/notes", { note: { title: "mine" } });
    assert.equal(created.status, 201, "used to be a 422 when default_notebook_id was not set");
    assert.equal(created.body.notebook_id, user.default_notebook_id);
});

test("one guest's changes never reach another guest", async () => {
    const first = await startGuest();
    const { notes, notebooks } = await contents(first.api);
    const payload = "<img src=x onerror=alert(1)>";

    assert.equal((await first.api.patch(`/api/notes/${notes[0].id}`, { note: { body: payload } })).status, 200);
    assert.equal((await first.api.delete(`/api/notebooks/${notebooks[0].id}`)).status, 200);

    const second = await startGuest();
    const theirs = await contents(second.api);
    assert.equal(theirs.notebooks.length, template.notebooks.length);
    assert.equal(theirs.notes.length, template.notes.length);
    assert.ok(theirs.notes.every((n) => !n.body.includes("onerror")));

    // and neither can read the other's notes
    assert.equal((await second.api.get(`/api/notes/${notes[1].id}`)).status, 404);
});

test("a guest login lasts 24 hours", async () => {
    const { api } = await startGuest();
    const token = api.cookie().replace(/^token=/, "");
    const { iat, exp } = jwt.decode(token);

    assert.equal(exp - iat, 24 * 60 * 60);

    const expired = jwt.sign({ id: jwt.decode(token).id, exp: Math.floor(Date.now() / 1000) - 10 }, process.env.JWT_SECRET);
    const late = client(ctx.baseUrl, `token=${expired}`);
    assert.equal((await late.get("/api/notes")).status, 401);
});

test("guests older than 24 hours are deleted on the next DEMO click, with everything they own", async () => {
    const old = await startGuest();
    const regular = await signUp(ctx.baseUrl, "longtime@example.com");
    await ctx.db.query(
        "UPDATE users SET created_at = now() - interval '25 hours' WHERE id = ANY($1)",
        [[old.user.id, regular.user.id]]
    );

    await startGuest();

    const { rows } = await ctx.db.query(`
        SELECT
            (SELECT count(*)::int FROM users WHERE id = $1) AS old_guest,
            (SELECT count(*)::int FROM notebooks WHERE user_id = $1) AS notebooks,
            (SELECT count(*)::int FROM notes WHERE user_id = $1) AS notes,
            (SELECT count(*)::int FROM tags WHERE author_id = $1) AS tags,
            (SELECT count(*)::int FROM users WHERE id = $2) AS regular_user`,
        [old.user.id, regular.user.id]);
    assert.deepEqual(rows[0], { old_guest: 0, notebooks: 0, notes: 0, tags: 0, regular_user: 1 },
        "only guests are cleaned up, never a regular account");

    assert.equal((await old.api.get("/api/notes")).status, 401);
});

test("the old shared demo account and guests cannot log in with a password", async () => {
    // the live database still has user 1's real password hash
    const { hash } = require("bcryptjs");
    await ctx.db.query("UPDATE users SET password = $1 WHERE id = 1", [await hash("123456", 10)]);

    const demo = await client(ctx.baseUrl).post("/api/auth/login", { email: "demo@gmail.com", password: "123456" });
    assert.equal(demo.status, 400);
    assert.deepEqual(demo.body, ["Use the DEMO button to try Noteworthy."]);

    const { user } = await startGuest();
    const guest = await client(ctx.baseUrl).post("/api/auth/login", { email: user.email, password: "!" });
    assert.equal(guest.status, 400);
});

test("the server never sends the demo password to the browser", () => {
    const fs = require("fs");
    const path = require("path");
    const files = ["LoginForm.jsx", "SignupForm.jsx"].map((f) =>
        fs.readFileSync(path.join(__dirname, "..", "src", "views", "components", "Session", f), "utf8"));
    files.forEach((source) => assert.doesNotMatch(source, /123456|demo@gmail\.com/));
});

test("DEMO is limited per visitor", async () => {
    // The limit is ten an hour per IP.
    const left = 10 - guestsMade;
    const statuses = [];
    for (let i = 0; i <= left; i++) {
        statuses.push((await client(ctx.baseUrl).post("/api/auth/guest")).status);
    }
    assert.deepEqual(statuses, [...Array(left).fill(201), 429]);

    const refused = await client(ctx.baseUrl).post("/api/auth/guest");
    assert.match(refused.body.error, /Too many demo accounts/);
});

test("the throttle counts per IP and in total, over a sliding hour", () => {
    const { createThrottle } = require("../server/demo/guest");
    let clock = 0;
    const allow = createThrottle({ perIp: 2, total: 3, windowMs: 1000, now: () => clock });

    assert.equal(allow("a"), true);
    assert.equal(allow("a"), true);
    assert.equal(allow("a"), false, "per-IP limit");
    assert.equal(allow("b"), true);
    assert.equal(allow("c"), false, "total limit");

    clock = 1001;
    assert.equal(allow("a"), true, "the window slides");
});

test("user 1's old token can still read but not write (kept from Tier 0)", async () => {
    const demo = clientAs(ctx.baseUrl, 1);
    assert.equal((await demo.get("/api/notes")).status, 200);
    assert.equal((await demo.post("/api/notebooks", { notebook: { name: "x" } })).status, 403);
});
