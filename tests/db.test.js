// A dropped idle connection reaches the pool as an "error" event. Without a
// listener that event throws and the server exits. Creating a Pool opens no
// connection, so this needs no database.
const { test } = require("node:test");
const assert = require("node:assert/strict");

test("an idle connection error is logged, and the server keeps running", () => {
    const pool = require("../server/db");
    const logged = [];
    const original = console.error;
    console.error = (...args) => logged.push(args.join(" "));
    try {
        assert.doesNotThrow(() => pool.emit("error", new Error("terminating connection")));
    } finally {
        console.error = original;
    }
    assert.match(logged[0], /terminating connection/);
});
