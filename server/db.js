const { Pool } = require("pg");

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

// An idle connection the database drops (a restart, a network blip) is
// reported as an "error" event on the pool. With no listener, Node treats it
// as unhandled and exits. Log it instead: the pool replaces the connection on
// the next query.
pool.on("error", (error) => {
    console.error("Idle database connection error:", error.message);
});

module.exports = pool;
