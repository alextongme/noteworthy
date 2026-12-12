// The note editor and the note list, without a browser: the formats the
// editor keeps, its word count, the note search, and a delete that fails.
require("./babel-register");

const { test } = require("node:test");
const assert = require("node:assert/strict");

const template = require("../server/demo/template.json");
const {
    FORMATS, countWords, SLASH_COMMANDS, filterCommands, slashQuery,
} = require("../src/views/components/Main/Notes/NoteEditor/editorConfig");
const { noteMatches } = require("../src/views/components/utils/utils");
const NoteSaver = require("../src/state/util/noteSaver").default;

// What a note's HTML contains, and the Quill format that keeps it.
const MARKUP_FORMATS = [
    [/<h[1-6]\b/, "header"],
    [/<(ol|ul)\b/, "list"],
    [/class="[^"]*ql-indent-/, "indent"],
    [/<pre\b/, "code-block"],
    [/<blockquote\b/, "blockquote"],
    [/<strong>/, "bold"],
    [/<em>/, "italic"],
    [/<u>/, "underline"],
    [/<s>/, "strike"],
    [/<a\s/, "link"],
    [/<img\s/, "image"],
    [/ql-video/, "video"],
    [/ql-font-/, "font"],
    [/ql-size-/, "size"],
    [/style="[^"]*(?<!-)color:/, "color"],
    [/background-color:/, "background"],
];

test("the editor keeps every format the demo notes use, headings included", () => {
    for (const note of template.notes) {
        for (const [markup, format] of MARKUP_FORMATS) {
            if (markup.test(note.body)) {
                assert.ok(FORMATS.includes(format), `"${note.title}" uses ${format}, which the editor would drop`);
            }
        }
    }
});

test("the word count counts words, not characters", () => {
    assert.equal(countWords("\n"), 0, "an empty note (Quill keeps one newline)");
    assert.equal(countWords("Hello world\n"), 2);
    assert.equal(countWords("  one\n\ntwo   three \n"), 3);
});

const labels = (query) => filterCommands(query).map((command) => command.label);

test("the / menu narrows to commands with a word starting with what was typed", () => {
    assert.equal(labels("").length, SLASH_COMMANDS.length, "just the / lists them all");
    assert.deepEqual(labels("hea"), ["Heading 1", "Heading 2"]);
    assert.deepEqual(labels("HEA"), ["Heading 1", "Heading 2"], "case doesn't matter");
    assert.deepEqual(labels("list"), ["Bullet list", "Numbered list"]);
    assert.deepEqual(labels("q"), ["Quote"]);
    assert.deepEqual(labels("u"), [], "middle of a word: no match, so the menu closes");
});

test("the / menu opens only for a / at the start of a line or after a space", () => {
    assert.equal(slashQuery("/"), "");
    assert.equal(slashQuery("/hea"), "hea");
    assert.equal(slashQuery("my note /co"), "co");
    assert.equal(slashQuery("a/b"), null, "a / inside a word");
    assert.equal(slashQuery("see https://x"), null, "a link");
    assert.equal(slashQuery("/hea "), null, "a space ends the command");
    assert.equal(slashQuery(""), null);
});

test("every / command is a format the editor keeps", () => {
    for (const command of SLASH_COMMANDS) {
        assert.ok(FORMATS.includes(command.format), `${command.label} uses ${command.format}`);
    }
});

const note = { title: "Groceries", body: "<p>Buy <strong>oat milk</strong> &amp; eggs</p>" };

test("search matches the title or the text, ignoring case and markup", () => {
    assert.ok(noteMatches(note, "grocer"));
    assert.ok(noteMatches(note, "OAT MILK"));
    assert.ok(noteMatches(note, "milk & eggs"));
    assert.ok(!noteMatches(note, "strong"), "tags in the HTML are not text");
    assert.ok(!noteMatches(note, "bread"));
});

test("search with several words needs all of them, in any order", () => {
    assert.ok(noteMatches(note, "eggs groceries"));
    assert.ok(!noteMatches(note, "eggs bread"));
});

test("a blank search matches every note, even one with no title", () => {
    assert.ok(noteMatches(note, ""));
    assert.ok(noteMatches(note, "   "));
    assert.ok(noteMatches({ title: null, body: null }, ""));
});

test("after a delete fails, the note saves again", async () => {
    const text = { title: "t", body: "<p>a</p>" };
    const sends = [];
    const saver = new NoteSaver({
        id: 5,
        ...text,
        read: () => ({ ...text }),
        send: (n) => { sends.push(n); return Promise.resolve(); },
    });

    saver.stop();
    text.body = "<p>typed while deleting</p>";
    saver.save();
    assert.equal(sends.length, 0, "nothing is sent while the delete is on its way");

    saver.resume();
    await saver.save();
    assert.equal(sends.length, 1);
    assert.equal(sends[0].body, "<p>typed while deleting</p>");
});
