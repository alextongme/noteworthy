const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, client } = require("./helpers");

let ctx;
before(async () => {
    ctx = await startApp();
});
after(async () => {
    await ctx.close();
});

test("a user can log in, and the password hash is never sent", async () => {
    await client(ctx.baseUrl).post("/api/auth/register", { email: "ada@example.com", password: "secret123" });

    const api = client(ctx.baseUrl);
    const res = await api.post("/api/auth/login", { email: "ada@example.com", password: "secret123" });

    assert.equal(res.status, 200);
    assert.equal(res.body.email, "ada@example.com");
    assert.equal(res.body.password, undefined, "the password hash is never sent");

    const session = await api.get("/api/auth/session");
    assert.equal(session.status, 200);
    assert.equal(session.body.id, res.body.id);
});

test("a wrong password is refused", async () => {
    const api = client(ctx.baseUrl);
    const res = await api.post("/api/auth/login", { email: "ada@example.com", password: "wrong-one" });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, ["Wrong email or password."]);
    assert.equal((await api.get("/api/auth/session")).status, 401);
});

test("an unknown email gets the same answer as a wrong password", async () => {
    const api = client(ctx.baseUrl);
    const res = await api.post("/api/auth/login", { email: "nobody@example.com", password: "123456" });

    assert.equal(res.status, 400);
    assert.deepEqual(res.body, ["Wrong email or password."]);

    const notString = await api.post("/api/auth/login", { email: "ada@example.com", password: ["secret123"] });
    assert.equal(notString.status, 400);
    assert.deepEqual(notString.body, ["Wrong email or password."]);
});

test("emails are stored lower-cased and logins ignore case", async () => {
    const api = client(ctx.baseUrl);
    const signup = await api.post("/api/auth/register", { email: " Grace@Example.COM ", password: "secret123" });
    assert.equal(signup.status, 201);
    assert.equal(signup.body.email, "grace@example.com");

    const again = await api.post("/api/auth/register", { email: "GRACE@example.com", password: "secret123" });
    assert.equal(again.status, 400);
    assert.deepEqual(again.body, ["There is an existing user with this email already."]);

    const login = await client(ctx.baseUrl).post("/api/auth/login", { email: "grace@EXAMPLE.com", password: "secret123" });
    assert.equal(login.status, 200);
    assert.equal(login.body.email, "grace@example.com");

    // A row saved before emails were lower-cased.
    await ctx.db.query("UPDATE users SET email = 'Grace@Example.com' WHERE email = 'grace@example.com'");
    const old = await client(ctx.baseUrl).post("/api/auth/login", { email: "grace@example.com", password: "secret123" });
    assert.equal(old.status, 200);
});

test("the API refuses requests without a login", async () => {
    const api = client(ctx.baseUrl);

    for (const url of ["/api/auth/session", "/api/notes", "/api/notebooks", "/api/tags"]) {
        assert.equal((await api.get(url)).status, 401, url);
    }
});

test("signing up creates a first notebook and a first note", async () => {
    const api = client(ctx.baseUrl);
    const res = await api.post("/api/auth/register", { email: "new@example.com", password: "secret123" });

    assert.equal(res.status, 201);
    assert.equal(res.body.username, "new");
    assert.ok(res.body.default_notebook_id);

    const notebooks = Object.values((await api.get("/api/notebooks")).body);
    assert.equal(notebooks.length, 1);
    assert.equal(notebooks[0].id, res.body.default_notebook_id);

    const notes = Object.values((await api.get("/api/notes")).body);
    assert.equal(notes.length, 1);
    assert.equal(notes[0].title, "Your first note!");
});

test("signing up writes the user, notebook and note in one statement", async () => {
    const realQuery = ctx.db.query;
    const writes = [];
    ctx.db.query = (text, params) => {
        if (/\b(INSERT|UPDATE|DELETE)\b/i.test(text)) writes.push(text);
        return realQuery.call(ctx.db, text, params);
    };

    let res;
    try {
        res = await client(ctx.baseUrl).post("/api/auth/register", { email: "atomic@example.com", password: "secret123" });
    } finally {
        ctx.db.query = realQuery;
    }

    assert.equal(res.status, 201);
    assert.equal(writes.length, 1, "one statement, so a failure part way leaves nothing behind");

    const { rows } = await ctx.db.query(
        `SELECT u.default_notebook_id, nb.id AS notebook_id, n.title
         FROM users u JOIN notebooks nb ON nb.user_id = u.id JOIN notes n ON n.notebook_id = nb.id
         WHERE u.email = $1`,
        ["atomic@example.com"]
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].default_notebook_id, rows[0].notebook_id);
    assert.equal(rows[0].title, "Your first note!");
});

test("signing up checks the email and the password", async () => {
    const api = client(ctx.baseUrl);

    const taken = await api.post("/api/auth/register", { email: "demo@gmail.com", password: "secret123" });
    assert.equal(taken.status, 400);
    assert.deepEqual(taken.body, ["There is an existing user with this email already."]);

    const short = await api.post("/api/auth/register", { email: "short@example.com", password: "123" });
    assert.equal(short.status, 400);
    assert.deepEqual(short.body, ["Password must be between 6 and 72 characters"]);

    const long = await api.post("/api/auth/register", { email: "long-pw@example.com", password: "p".repeat(40) });
    assert.equal(long.status, 201, "a 40-character password is fine");

    const tooLong = await api.post("/api/auth/register", { email: "too-long@example.com", password: "p".repeat(73) });
    assert.equal(tooLong.status, 400);
});

test("a 60-character email can sign up, sent as the username too like the form does", async () => {
    const email = `${"a".repeat(48)}@example.com`;
    assert.equal(email.length, 60);

    const res = await client(ctx.baseUrl).post("/api/auth/register", { email, username: email, password: "secret123" });
    assert.equal(res.status, 201);
    assert.equal(res.body.username, email);
});

test("logging out ends the session", async () => {
    const api = client(ctx.baseUrl);
    await api.post("/api/auth/login", { email: "ada@example.com", password: "secret123" });
    assert.equal((await api.get("/api/auth/session")).status, 200);

    assert.equal((await api.post("/api/auth/logout")).status, 200);
    assert.equal((await api.get("/api/auth/session")).status, 401);
});
