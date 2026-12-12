// Runs server/database.sql against DATABASE_URL, for Vercel's production build
// (bin/vercel-build.sh). Render's build uses psql; Vercel's build image is not
// documented to have it, so this uses pg, which the app already depends on.
//
// Preview builds (Dependabot opens many) have no DATABASE_URL and must never
// reach real data, so this does nothing unless both checks pass. The SQL file
// is safe to rerun: CREATE ... IF NOT EXISTS, two ALTERs and one seed row with
// ON CONFLICT DO NOTHING.
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

async function migrate() {
    if (process.env.VERCEL_ENV !== "production" || !process.env.DATABASE_URL) {
        console.log("Skipping database migration (not a production build with DATABASE_URL).");
        return;
    }

    const sql = fs.readFileSync(path.join(__dirname, "..", "server", "database.sql"), "utf8");
    // Neon's certificate is publicly trusted, so verify it. An sslmode in the
    // connection string replaces this setting; pg treats require as verify-full.
    const client = new Client({
        connectionString: process.env.DATABASE_URL,
        ssl: true,
    });

    console.log("Running database migrations...");
    await client.connect();
    try {
        // No parameters, so pg sends the whole file as one simple query and
        // Postgres runs its statements in order, the DO $$ ... $$ block included.
        await client.query(sql);
    } finally {
        await client.end();
    }
    console.log("Database migrations done.");
}

migrate().catch((error) => {
    console.error("Database migration failed:", error.message);
    process.exit(1);
});
