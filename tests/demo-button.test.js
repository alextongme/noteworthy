// While the server wakes up (about 30 seconds on Render's free plan), the
// DEMO button says so and can't start a second demo.
require("./babel-register");

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { renderToStaticMarkup } = require("react-dom/server");

const DemoButton = require("../src/views/components/Session/DemoButton").default;

// The component with setState applied at once, so no DOM is needed.
function button(startDemo) {
    const b = new DemoButton({ startDemo });
    b.setState = (change) => { b.state = { ...b.state, ...change }; };
    b.componentDidMount();
    return b;
}

test("DEMO waits for the server once, and says it is waking it", async () => {
    let finish;
    let calls = 0;
    const b = button(() => { calls += 1; return new Promise((resolve) => { finish = resolve; }); });

    assert.match(renderToStaticMarkup(b.render()), />DEMO</);

    b.start();
    b.start();
    assert.equal(calls, 1, "a second press starts nothing");
    const busy = renderToStaticMarkup(b.render());
    assert.match(busy, /disabled/);
    assert.match(busy, /Waking the server…/);

    finish();
    await new Promise(setImmediate);
    assert.match(renderToStaticMarkup(b.render()), />DEMO</);
});

test("after a failed start the button can be pressed again", async () => {
    let calls = 0;
    const b = button(async () => { calls += 1; });

    b.start();
    await new Promise(setImmediate);
    b.start();
    assert.equal(calls, 2);
});
