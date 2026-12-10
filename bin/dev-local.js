// `npm run dev:local`: the real app on this machine, with no database server.
// It runs on PGlite, a full Postgres compiled to WebAssembly that lives in this
// process (the same trick tests/helpers.js uses), so DEMO, sign up and login
// all work. Everything lives in memory: a restart starts from the seed again.
const fs = require("fs");
const path = require("path");
const express = require("express");

const root = path.join(__dirname, "..");

// Not a credential: it only signs login cookies for this in-memory database.
process.env.JWT_SECRET = process.env.JWT_SECRET || "dev-local-secret";
// Never reach the live database, even if a DATABASE_URL is set.
delete process.env.DATABASE_URL;

async function main() {
    const { PGlite } = await import("@electric-sql/pglite");
    const db = new PGlite();
    await db.exec(fs.readFileSync(path.join(root, "server", "database.sql"), "utf8"));

    // server/db.js would open a pg Pool. Put PGlite in its place before the
    // app loads; the routes only ever call query(text, params) and read rows.
    const dbPath = require.resolve("../server/db");
    require.cache[dbPath] = {
        id: dbPath,
        filename: dbPath,
        loaded: true,
        exports: { query: (text, params) => db.query(text, params) },
    };
    const app = require("../server/app");

    // On Render, bin/render-build.sh copies these two folders into dist/.
    // Here they are served straight from public/, so nothing is copied.
    const local = express();
    local.use("/images", express.static(path.join(root, "public", "images")));
    local.use("/fonts", express.static(path.join(root, "public", "fonts")));
    local.use(app);

    const port = process.env.PORT || 3001;
    local.listen(port, () => {
        console.log(`Noteworthy running at http://localhost:${port} (in-memory database; resets on restart)`);
    });
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
