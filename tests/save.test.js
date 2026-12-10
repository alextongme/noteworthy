// Save reliability: a note saves in order, says when it could not, sends a
// failed save again, and gets its last edit out when the tab closes. The
// editor's saving lives in NoteSaver so it can be tested here without a
// browser; the server half checks the body limit against PGlite.
require("./babel-register");

const { test, before, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, signUp } = require("./helpers");

const NoteSaver = require("../src/state/util/noteSaver").default;
const { KEEPALIVE_MAX_BYTES } = require("../src/state/util/noteSaver");
const noteApi = require("../src/state/util/noteApi");

// An editor stand-in: `text` is what the editor shows, `sends` every PATCH,
// and each PATCH waits until the test settles it.
function editor({ title = "t", body = "<p>a</p>" } = {}) {
    const text = { title, body };
    const sends = [];
    const statuses = [];
    const saver = new NoteSaver({
        id: 5,
        title,
        body,
        read: () => ({ ...text }),
        send: (note, options) => new Promise((resolve, reject) => {
            sends.push({ note, options, resolve, reject });
        }),
        onStatus: (status) => statuses.push(status),
    });
    return { saver, text, sends, statuses };
}

const failure = (status) => Object.assign(new Error("failed"), { status });

test("nothing is sent while the note matches what the server has", () => {
    const { saver, sends } = editor();

    saver.save();
    saver.assumeSaved({ body: "<p>a</p><p><br></p>" });

    assert.equal(sends.length, 0);
});

test("Quill rewriting the loaded note is not an edit", () => {
    const { saver, text, sends } = editor();

    text.body = "<p>a</p><p><br></p>";
    saver.assumeSaved({ body: text.body });
    saver.save();

    assert.equal(sends.length, 0);
});

test("a save says Saving, then Saved once the server answers", async () => {
    const { saver, text, sends, statuses } = editor();

    text.title = "new";
    const done = saver.save();
    assert.deepEqual(statuses, ["saving"]);
    assert.deepEqual(sends[0].note, { id: 5, title: "new", body: "<p>a</p>" });

    sends[0].resolve();
    await done;
    assert.deepEqual(statuses, ["saving", "saved"]);
});

test("only one save is in flight; the newest text goes when it finishes", async () => {
    const { saver, text, sends } = editor();

    text.body = "<p>first</p>";
    const done = saver.save();
    text.body = "<p>second</p>";
    saver.save();
    text.body = "<p>third</p>";
    saver.save();
    assert.equal(sends.length, 1, "the later saves wait");

    sends[0].resolve();
    await new Promise(setImmediate);
    assert.equal(sends.length, 2);
    assert.equal(sends[1].note.body, "<p>third</p>", "only the newest text is sent");

    sends[1].resolve();
    await done;
    assert.equal(sends.length, 2);
});

test("a failed save is not marked saved, so the next save sends it again", async () => {
    const { saver, text, sends, statuses } = editor();

    text.body = "<p>lost?</p>";
    const done = saver.save();
    sends[0].reject(failure(400));
    await done;
    assert.equal(statuses.at(-1), "error");
    assert.equal(saver.isDirty(), true);

    saver.save();
    assert.equal(sends.length, 2);
    assert.equal(sends[1].note.body, "<p>lost?</p>");
});

test("a note that is too large says so and is not sent again by itself", async () => {
    const { saver, text, sends, statuses } = editor();

    text.body = "<p>huge</p>";
    const done = saver.save();
    sends[0].reject(failure(413));
    await done;

    assert.equal(statuses.at(-1), "too-large");
    assert.equal(saver.retryTimer, null);
});

test("a server that is waking up gets the save again after a pause", async () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    try {
        const { saver, text, sends, statuses } = editor();

        text.body = "<p>retry me</p>";
        const done = saver.save();
        sends[0].reject(failure(502));
        await done;
        assert.equal(statuses.at(-1), "retrying");
        assert.equal(sends.length, 1);

        mock.timers.tick(5000);
        assert.equal(sends.length, 2);
        assert.equal(sends[1].note.body, "<p>retry me</p>");

        sends[1].resolve();
        await new Promise(setImmediate);
        assert.equal(statuses.at(-1), "saved");
    } finally {
        mock.timers.reset();
    }
});

test("retries stop after three, and stop at once when the note is deleted", async () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    try {
        const { saver, text, sends, statuses } = editor();
        text.body = "<p>down</p>";

        let done = saver.save();
        for (const wait of [5000, 10000, 20000]) {
            sends.at(-1).reject(failure(0));
            await done;
            assert.equal(statuses.at(-1), "retrying");
            mock.timers.tick(wait);
            done = new Promise(setImmediate);
        }
        sends.at(-1).reject(failure(0));
        await new Promise(setImmediate);
        assert.equal(statuses.at(-1), "error");
        assert.equal(sends.length, 4);

        const deleted = editor();
        deleted.text.body = "<p>gone</p>";
        const first = deleted.saver.save();
        deleted.sends[0].reject(failure(503));
        await first;
        deleted.saver.stop();
        mock.timers.tick(60000);
        assert.equal(deleted.sends.length, 1);
    } finally {
        mock.timers.reset();
    }
});

test("small saves use keepalive, big ones cannot", () => {
    const small = editor();
    small.text.body = "<p>short</p>";
    small.saver.save();
    assert.equal(small.sends[0].options.keepalive, true);

    const big = editor();
    big.text.body = `<p>${"x".repeat(KEEPALIVE_MAX_BYTES)}</p>`;
    big.saver.save();
    assert.equal(big.sends[0].options.keepalive, false);
});

test("closing the tab sends a small edit at once, without asking", () => {
    const { saver, text, sends } = editor();

    text.body = "<p>typed just now</p>";
    assert.equal(saver.flush(), true);
    assert.equal(sends.length, 1);
    assert.equal(sends[0].options.keepalive, true);
});

test("closing the tab skips the queue: the last edit goes now, not after the save in flight", () => {
    const { saver, text, sends } = editor();

    text.body = "<p>one</p>";
    saver.save();
    text.body = "<p>two</p>";
    assert.equal(saver.flush(), true);
    assert.equal(sends.length, 2);
    assert.equal(sends[1].note.body, "<p>two</p>");
});

test("closing the tab asks first while a big save could still be lost", () => {
    const { saver, text } = editor();

    text.body = `<p>${"x".repeat(KEEPALIVE_MAX_BYTES)}</p>`;
    assert.equal(saver.flush(), false);
});

test("closing the tab asks nothing when everything is saved", () => {
    assert.equal(editor().saver.flush(), true);
});

test("updateNote passes keepalive through to fetch", async () => {
    const real = global.fetch;
    let options;
    global.fetch = async (_url, opts) => {
        options = opts;
        return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
    };
    try {
        await noteApi.updateNote({ id: 5, title: "t", body: "b" }, { keepalive: true });
        assert.equal(options.keepalive, true);
        await noteApi.updateNote({ id: 5, title: "t", body: "b" });
        assert.equal(options.keepalive, false);
    } finally {
        global.fetch = real;
    }
});

// ---- server: the body limit ----

let ctx;
let api;
before(async () => {
    ctx = await startApp();
    ({ api } = await signUp(ctx.baseUrl, "photos@example.com"));
});
after(async () => {
    await ctx.close();
});

test("a note with a pasted photo (over 100 KB) saves", async () => {
    const note = (await api.post("/api/notes", { note: { title: "photo" } })).body;
    const body = `<p><img src="data:image/png;base64,${"A".repeat(600 * 1024)}"></p>`;

    const res = await api.patch(`/api/notes/${note.id}`, { note: { id: note.id, title: "photo", body } });

    assert.equal(res.status, 200);
    assert.equal((await api.get(`/api/notes/${note.id}`)).body.body.length, body.length);
});

test("a note over 2 MB is refused with a 413, not saved", async () => {
    const note = (await api.post("/api/notes", { note: { title: "too big" } })).body;
    const body = "A".repeat(2 * 1024 * 1024 + 1);

    const res = await api.patch(`/api/notes/${note.id}`, { note: { id: note.id, title: "too big", body } });

    assert.equal(res.status, 413);
    assert.equal((await api.get(`/api/notes/${note.id}`)).body.body, "");
});
