// Lets the tests require files from src/, which are written as ES modules
// with JSX. Each one is compiled with the same Babel presets webpack uses,
// turned into CommonJS for Node, the first time a test requires it. Files
// outside src/ (node_modules, the server) load as usual.
const fs = require("fs");
const path = require("path");
const babel = require("@babel/core");

const srcDir = path.join(__dirname, "..", "src") + path.sep;
const loadJs = require.extensions[".js"];

function compile(module, filename) {
    if (!filename.startsWith(srcDir)) return loadJs(module, filename);
    const { code } = babel.transformSync(fs.readFileSync(filename, "utf8"), {
        filename,
        babelrc: false,
        configFile: false,
        presets: [
            ["@babel/preset-env", { targets: { node: "current" }, modules: "commonjs" }],
            "@babel/preset-react",
        ],
    });
    module._compile(code, filename);
}

require.extensions[".js"] = compile;
require.extensions[".jsx"] = compile;
