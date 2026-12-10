// The note list shows each note as a line of plain text instead of running a
// read-only Quill (and every embedded video) per note.
require("./babel-register");

const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { createStore, applyMiddleware } = require("redux");
const thunk = require("redux-thunk").default;
const { Provider } = require("react-redux");
const { MemoryRouter, Route } = require("react-router-dom");

const rootReducer = require("../src/state/reducers/root").default;
const { snippet } = require("../src/views/components/utils/utils");
const NotesNav = require("../src/views/components/Main/Notes/NotesNav/NotesNav").default;

test("a snippet is the note's text, with paragraphs kept apart", () => {
    assert.equal(snippet("<p>Buy <strong>eggs</strong></p><p>and milk</p>"), "Buy eggs and milk");
    assert.equal(snippet("<ol><li>one</li><li>two</li></ol>"), "one two");
    assert.equal(snippet("<p>a<br>b</p>"), "a b");
});

test("a snippet decodes the entities Quill writes", () => {
    assert.equal(snippet("<p>Tom &amp; Jerry &lt;3 &quot;hi&quot; &#39;yo&#39; caf&#xe9;&nbsp;!</p>"), `Tom & Jerry <3 "hi" 'yo' café !`);
    assert.equal(snippet("<p>&bogus; &#0;</p>"), "&bogus; &#0;");
});

test("a snippet leaves out pictures and videos, and is cut short", () => {
    assert.equal(snippet('<p><img src="data:image/png;base64,AAAA"></p><iframe src="https://www.youtube.com/embed/x"></iframe><p>caption</p>'), "caption");
    assert.equal(snippet(`<p>${"word ".repeat(100)}</p>`, 20), "word word word word…");
    assert.equal(snippet(null), "");
    assert.equal(snippet(""), "");
});

test("the note list shows text, never the note's HTML", () => {
    const notebooks = { 1: { id: 1, name: "work", note_ids: [10] } };
    const notes = {
        10: {
            id: 10, title: "risky", notebook_id: 1, updated_at: "2026-12-01T00:00:00Z", tags: [],
            body: '<p>hello</p><img src=x onerror="alert(1)"><iframe class="ql-video" src="https://www.youtube.com/embed/x"></iframe><p>&lt;script&gt;</p>',
        },
    };
    const store = createStore(rootReducer, {
        entities: { users: { 3: { id: 3 } }, notebooks, notes, tags: {} },
        session: { id: 3 },
    }, applyMiddleware(thunk));

    const html = renderToStaticMarkup(
        React.createElement(Provider, { store },
            React.createElement(MemoryRouter, { initialEntries: ["/main/notes"] },
                React.createElement(Route, { path: "/main/notes", component: NotesNav })))
    );

    assert.match(html, /<p class="noteNavItem__snippet">hello &lt;script&gt;<\/p>/);
    assert.doesNotMatch(html, /<img|<iframe|onerror/);
});
