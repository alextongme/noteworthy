// The blank-page group: the app used to unmount to a white page when data
// arrived in an unexpected order, when a note was moved from a tag view, or
// when an error reached a form in a shape it could not map over. These run
// in Node with no browser, like frontend.test.js.
require("./babel-register");

const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { createStore, applyMiddleware } = require("redux");
const thunk = require("redux-thunk").default;
const { Provider } = require("react-redux");
const { MemoryRouter, Route } = require("react-router-dom");

// Quill needs a DOM the moment it is required. The note previews are the only
// place NotesNav uses it, so a stand-in that prints the body is enough here.
const quillPath = require.resolve("react-quill");
require.cache[quillPath] = {
    id: quillPath,
    filename: quillPath,
    loaded: true,
    exports: { __esModule: true, default: (props) => React.createElement("div", null, props.value) },
};

const rootReducer = require("../src/state/reducers/root").default;
const notebooksReducer = require("../src/state/reducers/notebooks").default;
const tagsReducer = require("../src/state/reducers/tags").default;
const { receiveNote, removeNote, moveNote } = require("../src/state/actions/note");
const { removeNotebook } = require("../src/state/actions/notebook");
const { apiFetch } = require("../src/state/util/apiHelper");
const ErrorBoundary = require("../src/views/components/utils/ErrorBoundary").default;
const NotesNav = require("../src/views/components/Main/Notes/NotesNav/NotesNav").default;
const NoteMove = require("../src/views/components/Main/Notes/NoteMove/NoteMove").default;

function freeze(value) {
    if (value && typeof value === "object") {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
    }
    return value;
}

// ---- reducers ----

function notebooksState() {
    return freeze({
        1: { id: 1, name: "work", note_ids: [10, 11, 12] },
        2: { id: 2, name: "home", note_ids: [20] },
    });
}

test("deleting a note this session never knew about leaves every notebook alone", () => {
    const before = notebooksState();
    const after = notebooksReducer(before, removeNote({ id: 99, notebook_id: 1, tag_ids: [] }));

    assert.deepEqual(after[1].note_ids, [10, 11, 12], "used to splice(-1, 1) and drop note 12");
    assert.equal(after, before);
});

test("deleting a note takes it off its notebook without editing the old state", () => {
    const after = notebooksReducer(notebooksState(), removeNote({ id: 11, notebook_id: 1, tag_ids: [] }));

    assert.deepEqual(after[1].note_ids, [10, 12]);
});

test("deleting a note whose notebook is not loaded does not throw", () => {
    const after = notebooksReducer(freeze({}), removeNote({ id: 11, notebook_id: 1, tag_ids: [] }));

    assert.deepEqual(after, {});
});

test("a new note is added to its notebook", () => {
    const before = notebooksState();
    const after = notebooksReducer(before, receiveNote({ id: 30, notebook_id: 2 }));

    assert.deepEqual(after[2].note_ids, [20, 30]);
    assert.equal(after[1], before[1], "an untouched notebook keeps the same object");
});

test("a moved note leaves its old notebook and joins the new one", () => {
    const after = notebooksReducer(notebooksState(), receiveNote({ id: 11, notebook_id: 2 }));

    assert.deepEqual(after[1].note_ids, [10, 12]);
    assert.deepEqual(after[2].note_ids, [20, 11]);
});

test("an ordinary save leaves the notebooks state as it was", () => {
    const before = notebooksState();

    assert.equal(notebooksReducer(before, receiveNote({ id: 11, notebook_id: 1 })), before);
});

test("deleting a notebook takes its notes off every tag", () => {
    const before = freeze({
        7: { id: 7, name: "urgent", note_ids: [10, 20] },
        8: { id: 8, name: "ideas", note_ids: [20] },
    });

    const after = tagsReducer(before, removeNotebook({ id: 1, note_ids: [10, 11, 12] }));

    assert.deepEqual(after[7].note_ids, [20]);
    assert.equal(after[8], before[8]);
});

// ---- apiFetch ----

async function withFetch(fake, fn) {
    const real = global.fetch;
    global.fetch = fake;
    try {
        return await fn();
    } finally {
        global.fetch = real;
    }
}

function respond(status, body, contentType = "application/json") {
    return async () => new Response(
        typeof body === "string" ? body : JSON.stringify(body),
        { status, headers: { "Content-Type": contentType } }
    );
}

async function rejection(fake) {
    return withFetch(fake, () => apiFetch("/api/x").then(
        () => assert.fail("should have rejected"),
        (error) => error
    ));
}

test("apiFetch keeps the server's validation messages", async () => {
    const error = await rejection(respond(400, ["Email is invalid", "Password is too short"]));

    assert.equal(error.status, 400);
    assert.deepEqual(error.responseJSON, ["Email is invalid", "Password is too short"]);
});

test("apiFetch turns { error } into a one-item list", async () => {
    const error = await rejection(respond(500, { error: "value too long" }));

    assert.deepEqual(error.responseJSON, ["value too long"]);
});

test("apiFetch gives a message by status when the body is not JSON", async () => {
    const tooLarge = await rejection(respond(413, "<html>Payload Too Large</html>", "text/html"));
    const waking = await rejection(respond(502, "<html>Bad Gateway</html>", "text/html"));
    const unauthorized = await rejection(respond(401, "Unauthorized", "text/plain"));
    const nullBody = await rejection(respond(401, null));

    assert.equal(tooLarge.status, 413);
    assert.match(tooLarge.responseJSON[0], /too large/);
    assert.match(waking.responseJSON[0], /waking up/);
    assert.equal(unauthorized.responseJSON.length, 1);
    assert.equal(typeof unauthorized.responseJSON[0], "string");
    assert.deepEqual(nullBody.responseJSON, unauthorized.responseJSON);
});

test("apiFetch turns a network failure into a message", async () => {
    const error = await rejection(async () => { throw new TypeError("Failed to fetch"); });

    assert.equal(error.status, 0);
    assert.match(error.responseJSON[0], /Couldn't reach the server/);
});

test("a failed login always leaves a list of strings for the forms to map", async () => {
    const store = createStore(rootReducer, applyMiddleware(thunk));
    const { login } = require("../src/state/actions/session");

    await withFetch(async () => { throw new TypeError("Failed to fetch"); }, () =>
        store.dispatch(login({ email: "a@b.co", password: "x" }))
    );

    const errors = store.getState().errors.session;
    assert.ok(Array.isArray(errors));
    assert.equal(errors.length, 1);
});

test("moveNote sends only the new notebook", async () => {
    let sent;
    const fake = async (url, options) => {
        sent = { url, method: options.method, body: JSON.parse(options.body) };
        return new Response(JSON.stringify({ id: 5, notebook_id: 2, notebook: { id: 2, name: "home" } }), { status: 200 });
    };
    const store = createStore(rootReducer, applyMiddleware(thunk));

    await withFetch(fake, () => store.dispatch(moveNote(5, 2)));

    assert.deepEqual(sent, { url: "/api/notes/5", method: "PATCH", body: { note: { id: 5, notebook: { id: 2 } } } });
    assert.equal(store.getState().entities.notes[5].notebook_id, 2);
});

// ---- components, after a refresh: notebooks loaded, notes and tags not ----

const user = { id: 3, first_name: "Ada", default_notebook_id: 1 };
const notebooks = { 1: { id: 1, name: "work", note_ids: [10, 11] } };
const notes = {
    10: { id: 10, title: "plan", body: "<p>a</p>", notebook_id: 1, notebook: { id: 1, name: "work" }, tags: [], updated_at: "2026-12-01" },
    11: { id: 11, title: "meeting", body: "<p>b</p>", notebook_id: 1, notebook: { id: 1, name: "work" }, tags: [], updated_at: "2026-12-02" },
};

function render(path, routePath, Component, entities, notesLoad = "loading") {
    const store = createStore(rootReducer, {
        entities: Object.assign({ users: { 3: user }, notebooks: {}, notes: {}, tags: {} }, entities),
        session: { id: 3 },
        ui: { notesLoad },
    }, applyMiddleware(thunk));

    return renderToStaticMarkup(
        React.createElement(Provider, { store },
            React.createElement(MemoryRouter, { initialEntries: [path] },
                React.createElement(Route, { path: routePath, component: Component })
            )
        )
    );
}

test("the notes list says it is loading, not that there are no notes, before anything arrives", () => {
    const html = render("/main/notes", "/main/notes", NotesNav, {});

    assert.match(html, /Loading your notes/);
    assert.doesNotMatch(html, /no notes to display/);
});

test("a failed first load says so and offers to try again", () => {
    const html = render("/main/notes", "/main/notes", NotesNav, {}, "failed");

    assert.match(html, /Couldn&#x27;t load your notes\./);
    assert.match(html, /Try again/);
    assert.doesNotMatch(html, /no notes to display/);
});

test("once loaded, a user with no notebooks is told there are no notes", () => {
    const html = render("/main/notes", "/main/notes", NotesNav, {}, "loaded");

    assert.match(html, /no notes to display/);
    assert.doesNotMatch(html, /Loading your notes/);
});

test("loading the notes ends as loaded, or as failed when a request fails", async () => {
    const { loadNotes } = require("../src/state/actions/note");

    const ok = createStore(rootReducer, applyMiddleware(thunk));
    assert.equal(ok.getState().ui.notesLoad, "loading");
    await withFetch(respond(200, []), () => ok.dispatch(loadNotes()));
    assert.equal(ok.getState().ui.notesLoad, "loaded");

    const down = createStore(rootReducer, applyMiddleware(thunk));
    await withFetch(respond(502, "Bad Gateway", "text/html"), () => down.dispatch(loadNotes()));
    assert.equal(down.getState().ui.notesLoad, "failed");
});

test("a notebook page renders before its notes arrive", () => {
    const html = render("/main/notebooks/1/notes", "/main/notebooks/:notebookId/notes", NotesNav, { notebooks });

    assert.match(html, /work/);
    assert.match(html, /0 notes/);
});

test("a notebook page lists its notes once they arrive", () => {
    const html = render("/main/notebooks/1/notes", "/main/notebooks/:notebookId/notes", NotesNav, { notebooks, notes });

    assert.match(html, /2 notes/);
    assert.ok(html.indexOf("meeting") < html.indexOf("plan"), "newest first");
});

test("a missing notebook says so instead of crashing", () => {
    const html = render("/main/notebooks/99/notes", "/main/notebooks/:notebookId/notes", NotesNav, { notebooks });

    assert.match(html, /Notebook not found/);
});

test("a tag page renders before the tags arrive, then says when the tag is missing", () => {
    const loading = render("/main/tags/7/notes", "/main/tags/:tagId/notes", NotesNav, { notebooks });
    assert.match(loading, /0 notes/);
    assert.doesNotMatch(loading, /not found/);

    const missing = render("/main/tags/7/notes", "/main/tags/:tagId/notes", NotesNav, {
        notebooks, tags: { 8: { id: 8, name: "ideas", note_ids: [] } },
    });
    assert.match(missing, /Tag not found/);
});

test("a tag page skips note ids whose notes have not arrived", () => {
    const html = render("/main/tags/7/notes", "/main/tags/:tagId/notes", NotesNav, {
        notebooks, notes, tags: { 7: { id: 7, name: "urgent", note_ids: [10, 404] } },
    });

    assert.match(html, /urgent/);
    assert.match(html, /1 notes/);
});

test("Move note opens from a tag view", () => {
    const html = render("/main/tags/7/notes/10", "/main", NoteMove, {
        notebooks: Object.assign({}, notebooks, { 2: { id: 2, name: "home", note_ids: [] } }),
        notes,
    });

    assert.match(html, /Move note &quot;plan&quot;/);
    assert.match(html, /currently in: &quot;work&quot;/);
    assert.match(html, />home</);
});

test("Move note renders nothing while the note has not arrived", () => {
    const html = render("/main/notebooks/1/notes/10", "/main", NoteMove, { notebooks });

    assert.equal(html, "");
});

// ---- error boundary ----

test("the error boundary keeps an error until the path changes", () => {
    const caught = ErrorBoundary.getDerivedStateFromError(new Error("boom"));
    const state = Object.assign({ resetKey: "/main/notes" }, caught);

    assert.equal(ErrorBoundary.getDerivedStateFromProps({ resetKey: "/main/notes" }, state), null);
    assert.deepEqual(
        ErrorBoundary.getDerivedStateFromProps({ resetKey: "/main/tags" }, state),
        { error: null, resetKey: "/main/tags" }
    );
});

test("the error boundary shows its message instead of the children after an error", () => {
    const boundary = new ErrorBoundary({ resetKey: "/", children: "fine" });
    assert.equal(boundary.render(), "fine");

    boundary.state = Object.assign({}, boundary.state, { error: new Error("boom") });
    const html = renderToStaticMarkup(boundary.render());
    assert.match(html, /Something went wrong\./);
    assert.match(html, /Reload/);
});

// ---- the per-visitor demo (batch 3) ----

test("DEMO asks the server for a guest, and no password leaves the browser", async () => {
    const { startDemo } = require("../src/state/actions/session");
    let sent;
    const fake = async (url, options) => {
        sent = { url, method: options.method, body: options.body };
        return new Response(JSON.stringify({ id: 42, first_name: "Demo" }), { status: 201 });
    };
    const store = createStore(rootReducer, applyMiddleware(thunk));

    await withFetch(fake, () => store.dispatch(startDemo()));

    assert.deepEqual(sent, { url: "/api/auth/guest", method: "POST", body: undefined });
    assert.equal(store.getState().session.id, 42);
});

test("a 401 while logged in logs out and sends the browser to the login page", async () => {
    const { setUnauthorizedHandler } = require("../src/state/util/apiHelper");
    const { sessionEndedHandler, SESSION_ENDED } = require("../src/state/util/sessionEnded");
    const store = createStore(rootReducer, { session: { id: 42 } }, applyMiddleware(thunk));
    const location = { hash: "#/main/notes" };
    setUnauthorizedHandler(sessionEndedHandler(store, location));

    try {
        await rejection(respond(401, "Unauthorized", "text/plain"));

        assert.equal(store.getState().session.id, null);
        assert.deepEqual(store.getState().errors.session, [SESSION_ENDED]);
        assert.equal(location.hash, "#/login");

        // a failed login while logged out (also a 401) is left alone
        location.hash = "#/login";
        store.dispatch({ type: "CLEAR_SESSION_ERRORS" });
        await rejection(respond(401, "Unauthorized", "text/plain"));
        assert.deepEqual(store.getState().errors.session, []);
    } finally {
        setUnauthorizedHandler(null);
    }
});

// ---- modal ----

test("an open modal is a labelled dialog", () => {
    const Modal = require("../src/views/components/Main/Modal/Modal").default;
    const store = createStore(rootReducer, {
        entities: { users: { 3: user }, notebooks, notes: {}, tags: {} },
        session: { id: 3 },
        ui: { modal: "Create notebook" },
    }, applyMiddleware(thunk));

    const html = renderToStaticMarkup(
        React.createElement(Provider, { store },
            React.createElement(MemoryRouter, { initialEntries: ["/main/notebooks"] }, React.createElement(Modal)))
    );

    assert.match(html, /<section class="modal__child" role="dialog" aria-modal="true" aria-label="Create notebook">/);
});
