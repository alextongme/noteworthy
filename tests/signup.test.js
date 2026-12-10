// Signup and login forms: email fields are type="email", new passwords ask
// the browser to suggest one, and a user with no first or last name is shown
// by their username.
require("./babel-register");

const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { createStore, applyMiddleware } = require("redux");
const thunk = require("redux-thunk").default;
const { Provider } = require("react-redux");
const { MemoryRouter } = require("react-router-dom");

const rootReducer = require("../src/state/reducers/root").default;
const Home = require("../src/views/components/Home/Home").default;
const SignupContainer = require("../src/views/components/Session/SignupContainer").default;
const LoginContainer = require("../src/views/components/Session/LoginContainer").default;
const { displayName, isGuest } = require("../src/views/components/utils/utils");

global.window = { nLogo: "/images/logo.png", lionHome: "/images/lionHome.png", github: "/images/github.png" };

function render(Component) {
    const store = createStore(rootReducer, applyMiddleware(thunk));
    return renderToStaticMarkup(
        React.createElement(Provider, { store },
            React.createElement(MemoryRouter, null, React.createElement(Component)))
    );
}

const inputs = (html) => html.match(/<input[^>]*>/g) || [];
const attr = (tag, name) => (tag.match(new RegExp(`${name}="([^"]*)"`)) || [])[1];

for (const [name, Component, passwordHint] of [
    ["landing signup", Home, "new-password"],
    ["signup page", SignupContainer, "new-password"],
    ["login page", LoginContainer, "current-password"],
]) {
    test(`${name}: the email field is type="email" and the password is ${passwordHint}`, () => {
        const fields = inputs(render(Component));
        const email = fields.find((tag) => attr(tag, "name") === "email");
        const password = fields.find((tag) => attr(tag, "type") === "password");

        assert.equal(attr(email, "type"), "email");
        assert.equal(attr(password, "autoComplete"), passwordHint);
    });
}

test("a user with no first or last name is shown by their username", () => {
    assert.equal(displayName({ first_name: null, last_name: null, username: "ada" }), "ada");
    assert.equal(displayName({ first_name: "", last_name: "", username: "ada" }), "ada");
    assert.equal(displayName({ first_name: "Ada", last_name: null, username: "ada" }), "Ada");
    assert.equal(displayName({ first_name: "Ada", last_name: "Lovelace", username: "ada" }), "Ada Lovelace");
});

test("only a DEMO guest gets the demo photo, never a signup", () => {
    assert.equal(isGuest({ username: "guest_0123456789abcdef" }), true);
    assert.equal(isGuest({ username: "guest_me@example.com" }), false);
    assert.equal(isGuest({ username: "ada@example.com" }), false);
    assert.equal(isGuest({ username: null }), false);
    assert.equal(isGuest(undefined), false);
});
