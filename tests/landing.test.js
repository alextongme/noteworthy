// The landing page says only true things, its keyboard scrolling leaves form
// fields alone, and index.html describes the live site correctly.
require("./babel-register");

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { createStore, applyMiddleware } = require("redux");
const thunk = require("redux-thunk").default;
const { Provider } = require("react-redux");
const { MemoryRouter } = require("react-router-dom");

const rootReducer = require("../src/state/reducers/root").default;
const Home = require("../src/views/components/Home/Home").default;
const { isTypingTarget } = require("../src/views/components/Home/Home");

// index.jsx sets the image paths on window before anything renders.
global.window = { nLogo: "/images/logo.png", lionHome: "/images/lionHome.png", github: "/images/github.png" };

function landingText() {
    const store = createStore(rootReducer, applyMiddleware(thunk));
    const html = renderToStaticMarkup(
        React.createElement(Provider, { store },
            React.createElement(MemoryRouter, null, React.createElement(Home)))
    );
    return html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
}

test("the landing page has no made-up quotes, numbers or features", () => {
    const text = landingText();

    for (const made_up of [
        "Keanu Reeves", "Bernie Sanders", "Barack Obama",
        "10M+", "47%", "3.2x", "70%", "5x faster", "non-users",
        "Share your notes", "store your files", "Terms of Service", "Privacy Policy", "powerful search",
    ]) {
        assert.ok(!text.includes(made_up), `still says "${made_up}"`);
    }
});

test("the landing page lists what the app really does", () => {
    const text = landingText();

    for (const line of ["Rich text", "Saves as you type", "Notebooks and tags", "Tongula Mode", "Press DEMO"]) {
        assert.ok(text.includes(line), `missing "${line}"`);
    }
});

test("W, S and the arrows scroll the page, but not while typing in a field", () => {
    assert.equal(isTypingTarget({ tagName: "INPUT" }), true);
    assert.equal(isTypingTarget({ tagName: "TEXTAREA" }), true);
    assert.equal(isTypingTarget({ tagName: "SELECT" }), true);
    assert.equal(isTypingTarget({ tagName: "DIV", isContentEditable: true }), true);
    assert.equal(isTypingTarget({ tagName: "BODY" }), false);
    assert.equal(isTypingTarget({ tagName: "DIV", isContentEditable: false }), false);
    assert.equal(isTypingTarget(null), false);
});

test("index.html points shares at the live site with a correct image", () => {
    const html = fs.readFileSync(path.join(__dirname, "..", "src", "index.html"), "utf8");
    const meta = (property) => {
        const match = html.match(new RegExp(`<meta property="${property}" content="([^"]*)"`));
        return match && match[1];
    };

    assert.match(html, /<html lang="en">/);
    assert.match(html, /<meta name="description" content="[^"]+">/);
    assert.equal(meta("og:url"), "https://noteworthy.alextong.me/");
    assert.equal(meta("og:image"), "https://noteworthy.alextong.me/images/noteworthy.png");
    assert.equal(meta("og:image:type"), "image/png");
    assert.ok(meta("og:description"), "og:description uses property=, not name=");
    assert.doesNotMatch(meta("og:description"), /Evernote|Material/, "the old clone copy is gone");
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
    assert.match(html, /<link rel="apple-touch-icon" href="\/images\/apple-touch-icon\.png">/);
    assert.ok(fs.statSync(path.join(__dirname, "..", "public", "images", "apple-touch-icon.png")).size > 0);
    assert.ok(!/tongsalex\.com/.test(html));
    assert.ok(!/Raleway/.test(html), "Raleway is not used anywhere");
});

test("index.html has no inline script or event handler, which script-src would block", () => {
    const html = fs.readFileSync(path.join(__dirname, "..", "src", "index.html"), "utf8");

    // A JSON-LD data block never runs, so script-src does not apply to it.
    const code = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
    const scripts = [...code.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
    scripts.forEach((tag) => assert.match(tag, /\ssrc="https:\/\/kit\.fontawesome\.com\//, tag));
    assert.ok(!/<script\b[^>]*>[^<\s]/.test(code), "no inline script body");
    assert.ok(!/\son[a-z]+\s*=/i.test(html), "no onload= or other handler");
    assert.ok(!/cdn\.quilljs\.com/.test(html), "Quill's stylesheet comes from the bundle");
});

test("index.html credits Alex Tong and alextong.me before the app runs", () => {
    const html = fs.readFileSync(path.join(__dirname, "..", "src", "index.html"), "utf8");

    assert.match(html, /<meta name="description" content="[^"]*by Alex Tong[^"]*">/);
    assert.match(html, /<link rel="canonical" href="https:\/\/noteworthy\.alextong\.me\/">/);
    const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(block, "a JSON-LD block");
    const data = JSON.parse(block[1]);
    assert.equal(data.url, "https://noteworthy.alextong.me/");
    assert.equal(data.author["@id"], "https://alextong.me/#person", "the same Person as alextong.me");
    assert.equal(data.author.name, "Alex Tong");
    assert.match(html, /<noscript>[\s\S]*href="https:\/\/alextong\.me\/work\?[^"]*"[\s\S]*<\/noscript>/);
});

test("every image on the landing page has alt text, empty when it is decoration", () => {
    const store = createStore(rootReducer, applyMiddleware(thunk));
    const html = renderToStaticMarkup(
        React.createElement(Provider, { store },
            React.createElement(MemoryRouter, null, React.createElement(Home)))
    );
    const images = html.match(/<img[^>]*>/g) || [];

    assert.ok(images.length > 0);
    for (const img of images) assert.match(img, /alt="/, img);
    assert.match(html, /<img[^>]*alt="noteworthy home"/, "the logo is the home link's only content");
});

test("with reduced motion, the headline shows whole instead of typing itself out", () => {
    const render = () => {
        const store = createStore(rootReducer, applyMiddleware(thunk));
        return renderToStaticMarkup(
            React.createElement(Provider, { store },
                React.createElement(MemoryRouter, null, React.createElement(Home)))
        );
    };

    window.matchMedia = (query) => ({ matches: query === "(prefers-reduced-motion: reduce)" });
    try {
        const html = render();
        assert.match(html, /<div class="home__h1--left">Notes<br\/>worthy<br\/>for any moment\.<\/div>/);
        assert.doesNotMatch(html, /class="Typist/);
    } finally {
        delete window.matchMedia;
    }

    assert.match(render(), /class="Typist home__h1--left"/, "typed out when motion is fine");
});
