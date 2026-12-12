// Unknown addresses: an API path that doesn't exist answers with JSON, and an
// unknown page in the app redirects instead of showing a blank screen.
require("./babel-register");

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { createStore, applyMiddleware } = require("redux");
const thunk = require("redux-thunk").default;
const { Provider } = require("react-redux");
const { StaticRouter } = require("react-router-dom");
const { startApp, client, signUp } = require("./helpers");

// Quill needs a DOM the moment it is required; the editor isn't rendered here.
const quillPath = require.resolve("react-quill");
require.cache[quillPath] = {
    id: quillPath,
    filename: quillPath,
    loaded: true,
    exports: { __esModule: true, default: () => null },
};

const rootReducer = require("../src/state/reducers/root").default;
const App = require("../src/routes/index").default;

let ctx;
before(async () => {
    ctx = await startApp();
});
after(async () => {
    await ctx.close();
});

test("an unknown API path gets a JSON 404, not the app's page", async () => {
    const { api } = await signUp(ctx.baseUrl, "routes@example.com");

    for (const [method, url] of [["get", "/api/nope"], ["post", "/api/notes/1/nope"], ["get", "/api/auth/lookForUser?email=a@b.co"]]) {
        const res = await api[method](url, method === "post" ? {} : undefined);
        assert.equal(res.status, 404, url);
        assert.deepEqual(res.body, { error: "Not found" }, url);
    }
});

test("GET /healthz answers 200 without touching the database", async () => {
    const realQuery = ctx.db.query;
    let queries = 0;
    ctx.db.query = (...args) => {
        queries += 1;
        return realQuery.apply(ctx.db, args);
    };

    try {
        const res = await fetch(`${ctx.baseUrl}/healthz`, { signal: AbortSignal.timeout(10000) });
        assert.equal(res.status, 200);
        assert.equal(await res.text(), "ok");
        assert.equal(res.headers.get("cache-control"), "no-store");
        assert.equal(queries, 0);
    } finally {
        ctx.db.query = realQuery;
    }
});

// Where the app sends a visitor who opens `path`. StaticRouter records a
// redirect in its context instead of following it.
function redirectFor(path, loggedIn) {
    // Set here, not at the top: PGlite takes a global window to mean it runs
    // in a browser.
    global.window = { nLogo: "/images/logo.png", lionHome: "/images/lionHome.png", github: "/images/github.png" };
    global.localStorage = { getItem: () => null, setItem: () => {} };
    const user = { id: 3, username: "ada", email: "ada@example.com", first_name: null, last_name: null };
    const store = createStore(rootReducer, loggedIn ? {
        entities: { users: { 3: user }, notebooks: {}, notes: {}, tags: {} },
        session: { id: 3 },
    } : undefined, applyMiddleware(thunk));

    const context = {};
    renderToStaticMarkup(
        React.createElement(Provider, { store },
            React.createElement(StaticRouter, { location: path, context },
                React.createElement(App)))
    );
    return context.url;
}

test("an unknown page redirects instead of showing a blank screen", () => {
    assert.equal(redirectFor("/foo", false), "/");
    assert.equal(redirectFor("/foo", true), "/");
    assert.equal(redirectFor("/main", true), "/main/notes");
    assert.equal(redirectFor("/main/foo", true), "/main/notes");
});

test("known pages don't redirect", () => {
    assert.equal(redirectFor("/", false), undefined);
    assert.equal(redirectFor("/login", false), undefined);
    for (const path of ["/main/notes", "/main/notes/5", "/main/notebooks", "/main/notebooks/1/notes", "/main/notebooks/1/notes/5", "/main/tags", "/main/tags/2/notes", "/main/tags/2/notes/5"]) {
        assert.equal(redirectFor(path, true), undefined, path);
    }
});
