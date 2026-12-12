// Front-end tests: the Redux reducers that keep notes and tags in step, and
// the tag row in the note editor. They run in Node like the API tests, with
// no browser: reducers are plain functions, and the component is rendered
// to HTML with react-dom/server.
require("./babel-register");

const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { MemoryRouter } = require("react-router-dom");

const notesReducer = require("../src/state/reducers/notes").default;
const tagsReducer = require("../src/state/reducers/tags").default;
const { receiveTag, removeTag } = require("../src/state/actions/tag");
const { removeNote } = require("../src/state/actions/note");
const NoteTags = require("../src/views/components/Main/Notes/NoteEditor/NoteTags").default;
const { tagNameToAdd } = require("../src/views/components/Main/Notes/NoteEditor/NoteTags");

// Deep-freezes the old state, so a reducer that edits it in place throws
// instead of passing.
function freeze(value) {
    if (value && typeof value === "object") {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
    }
    return value;
}

const work = { id: 7, name: "work" };

function notesState() {
    return freeze({
        1: { id: 1, title: "plan", tags: [] },
        2: { id: 2, title: "meeting", tags: [work] },
        3: { id: 3, title: "groceries", tags: [] },
    });
}

test("adding a tag to a note puts it on that note only", () => {
    const before = notesState();
    const after = notesReducer(before, receiveTag({ ...work, note_ids: [2, 1] }));

    assert.deepEqual(after[1].tags.map((t) => t.name), ["work"]);
    assert.equal(after[2].tags.length, 1, "a note that already had the tag does not get it twice");
    assert.equal(after[3], before[3], "an untouched note keeps the same object");
});

test("taking a tag off a note removes it from that note", () => {
    const after = notesReducer(notesState(), receiveTag({ ...work, note_ids: [] }));

    assert.deepEqual(after[2].tags, []);
});

test("deleting a tag removes it from every note and from the tag list", () => {
    const notes = notesReducer(notesState(), removeTag({ id: work.id }));
    assert.deepEqual(notes[2].tags, []);

    const tags = tagsReducer(freeze({ 7: { ...work, note_ids: [2] } }), removeTag({ id: work.id }));
    assert.deepEqual(tags, {});
});

test("deleting a note takes it off its tags without editing the old state", () => {
    const before = freeze({
        7: { ...work, note_ids: [2, 5] },
        8: { id: 8, name: "ideas", note_ids: [5] },
    });

    const after = tagsReducer(before, removeNote({ id: 2, notebook_id: 1, tag_ids: [7, 99] }));

    assert.deepEqual(after[7].note_ids, [5]);
    assert.equal(after[8], before[8]);
});

test("a typed tag is trimmed, and blanks or repeats are not sent", () => {
    const tags = [{ id: 7, name: "work" }];

    assert.equal(tagNameToAdd("  ideas ", tags), "ideas");
    assert.equal(tagNameToAdd("   ", tags), null);
    assert.equal(tagNameToAdd("work", tags), null);
});

test("the tag row shows each tag with a labelled remove button", () => {
    const html = renderToStaticMarkup(
        React.createElement(MemoryRouter, null,
            React.createElement(NoteTags, {
                tags: [{ id: 7, name: "work" }, { id: 8, name: "ideas" }],
                onAdd() {},
                onRemove() {},
            })
        )
    );

    // Each tag's name links to the notes with that tag.
    assert.match(html, /<a[^>]*href="\/main\/tags\/7\/notes"[^>]*>work<\/a><button[^>]*aria-label="Remove tag work"/);
    assert.match(html, /<a[^>]*href="\/main\/tags\/8\/notes"[^>]*>ideas<\/a><button[^>]*aria-label="Remove tag ideas"/);
    assert.match(html, /<input[^>]*placeholder="Add a tag"/);
});
