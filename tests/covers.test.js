// Cover images on notebooks and tags: set, served, replaced, removed, and
// never readable or changeable by another user.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, signUp } = require("./helpers");

// A 1x1 JPEG and a 1x1 PNG, as the browser would send them.
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

let ctx;
let alice;
let bob;
let notebook;
let tag;

before(async () => {
    ctx = await startApp();
    alice = await signUp(ctx.baseUrl, "alice@example.com");
    bob = await signUp(ctx.baseUrl, "bob@example.com");
    notebook = (await alice.api.post("/api/notebooks", { notebook: { name: "Trips" } })).body;
    const note = (await alice.api.post("/api/notes", {
        note: { title: "Lisbon", body: "<p>tiles</p>", notebook_id: notebook.id },
    })).body;
    tag = (await alice.api.post("/api/tags", { tag: { name: "travel", note_id: note.id } })).body;
});
after(async () => {
    await ctx.close();
});

// The cover's bytes and headers, fetched as alice's browser would.
async function fetchCover(api, url) {
    const res = await fetch(ctx.baseUrl + url, { headers: { Cookie: api.cookie() } });
    return { status: res.status, type: res.headers.get("content-type"), cache: res.headers.get("cache-control"), bytes: Buffer.from(await res.arrayBuffer()) };
}

for (const kind of ["notebooks", "tags"]) {
    const item = () => (kind === "notebooks" ? notebook : tag);

    test(`${kind}: a new one has no cover`, async () => {
        const list = (await alice.api.get(`/api/${kind}`)).body;
        assert.equal(list[item().id].cover_at, null);
        assert.equal((await fetchCover(alice.api, `/api/${kind}/${item().id}/cover`)).status, 404);
    });

    test(`${kind}: a cover is saved, listed by date only, and served as an image`, async () => {
        const res = await alice.api.put(`/api/${kind}/${item().id}/cover`, { cover: JPEG });
        assert.equal(res.status, 200);
        assert.ok(res.body.cover_at);
        assert.equal(res.body.cover, undefined);

        const list = (await alice.api.get(`/api/${kind}`)).body;
        assert.equal(list[item().id].cover_at, res.body.cover_at);
        assert.equal(JSON.stringify(list).includes("base64"), false);

        const cover = await fetchCover(alice.api, `/api/${kind}/${item().id}/cover?v=1`);
        assert.equal(cover.status, 200);
        assert.equal(cover.type, "image/jpeg");
        assert.match(cover.cache, /private/);
        assert.deepEqual(cover.bytes, Buffer.from(JPEG.split(",")[1], "base64"));
    });

    test(`${kind}: a new cover replaces the old one and gets a new date`, async () => {
        const before = (await alice.api.get(`/api/${kind}`)).body[item().id].cover_at;
        const res = await alice.api.put(`/api/${kind}/${item().id}/cover`, { cover: PNG });
        assert.equal(res.status, 200);
        assert.notEqual(res.body.cover_at, before);
        assert.equal((await fetchCover(alice.api, `/api/${kind}/${item().id}/cover`)).type, "image/png");
    });

    test(`${kind}: anything but a JPEG, PNG or WebP data URL is refused`, async () => {
        const refused = [
            "data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+",
            "data:text/html;base64,PGgxPmhpPC9oMT4=",
            "https://example.com/cat.jpg",
            "/images/demo/cat.jpg",
            "data:image/jpeg;base64,not base64!",
            `data:image/jpeg;base64,${"A".repeat(600000)}`,
            "",
            123,
        ];
        for (const cover of refused) {
            const res = await alice.api.put(`/api/${kind}/${item().id}/cover`, { cover });
            assert.equal(res.status, 422, `should refuse ${String(cover).slice(0, 40)}`);
        }
        // The PNG from the test before is still there
        assert.equal((await fetchCover(alice.api, `/api/${kind}/${item().id}/cover`)).type, "image/png");
    });

    test(`${kind}: another user can't see, set or remove the cover`, async () => {
        assert.equal((await fetchCover(bob.api, `/api/${kind}/${item().id}/cover`)).status, 404);
        assert.equal((await bob.api.put(`/api/${kind}/${item().id}/cover`, { cover: JPEG })).status, 404);
        assert.equal((await bob.api.delete(`/api/${kind}/${item().id}/cover`)).status, 404);
        assert.equal((await fetchCover(alice.api, `/api/${kind}/${item().id}/cover`)).type, "image/png");
    });

    test(`${kind}: removing the cover clears it`, async () => {
        const res = await alice.api.delete(`/api/${kind}/${item().id}/cover`);
        assert.equal(res.status, 200);
        assert.equal(res.body.cover_at, null);
        assert.equal((await fetchCover(alice.api, `/api/${kind}/${item().id}/cover`)).status, 404);
    });
}

test("renaming a notebook keeps its cover", async () => {
    await alice.api.put(`/api/notebooks/${notebook.id}/cover`, { cover: JPEG });
    const res = await alice.api.patch(`/api/notebooks/${notebook.id}`, { notebook: { name: "Travel" } });
    assert.equal(res.status, 200);
    assert.ok(res.body.cover_at);
    assert.equal((await fetchCover(alice.api, `/api/notebooks/${notebook.id}/cover`)).status, 200);
});
