// Test harness: runs the real Express app against PGlite, a full Postgres
// compiled to WebAssembly that lives in this process. Each test file gets a
// fresh database built from server/database.sql (schema + demo seed), so the
// tests need no database server and can never reach the live one.
const fs = require("fs");
const path = require("path");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret";
delete process.env.DATABASE_URL;

async function startApp() {
    const { PGlite } = await import("@electric-sql/pglite");
    const db = new PGlite();
    const schema = fs.readFileSync(path.join(__dirname, "..", "server", "database.sql"), "utf8");
    await db.exec(schema);

    // server/db.js would open a pg Pool. Put PGlite in its place before the
    // app loads; the routes only ever call query(text, params) and read rows.
    const dbPath = require.resolve("../server/db");
    require.cache[dbPath] = {
        id: dbPath,
        filename: dbPath,
        loaded: true,
        exports: { query: (text, params) => db.query(text, params) },
    };

    const app = require("../server/app");
    const server = await new Promise((resolve) => {
        const s = app.listen(0, () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    async function close() {
        await new Promise((resolve) => server.close(resolve));
        await db.close();
    }

    return { baseUrl, db, close };
}

// A tiny HTTP client that keeps the login cookie between calls, like a browser.
// Pass a cookie ("token=...") to start out logged in.
function client(baseUrl, startCookie = "") {
    let cookie = startCookie;

    async function request(method, url, body) {
        const headers = { "Content-Type": "application/json" };
        if (cookie) headers.Cookie = cookie;

        const res = await fetch(baseUrl + url, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
            // A request the server never answers fails the test instead of hanging it.
            signal: AbortSignal.timeout(10000),
        });

        const setCookie = res.headers.get("set-cookie");
        if (setCookie) cookie = setCookie.split(";")[0];

        const text = await res.text();
        let json = null;
        try {
            json = JSON.parse(text);
        } catch (error) {
            json = null;
        }
        return { status: res.status, body: json, headers: res.headers };
    }

    return {
        get: (url) => request("GET", url),
        post: (url, body) => request("POST", url, body),
        patch: (url, body) => request("PATCH", url, body),
        put: (url, body) => request("PUT", url, body),
        delete: (url, body) => request("DELETE", url, body),
        cookie: () => cookie,
    };
}

// Registers a new user and returns a client that is logged in as them.
async function signUp(baseUrl, email) {
    const api = client(baseUrl);
    const res = await api.post("/api/auth/register", { email, password: "secret123" });
    if (res.status !== 201) {
        throw new Error(`sign up failed for ${email}: ${res.status} ${JSON.stringify(res.body)}`);
    }
    return { api, user: res.body };
}

// A client holding a login token for any user id, signed with the test secret.
function clientAs(baseUrl, userId) {
    const { sign } = require("jsonwebtoken");
    return client(baseUrl, `token=${sign({ id: userId }, process.env.JWT_SECRET)}`);
}

module.exports = { startApp, client, clientAs, signUp };
