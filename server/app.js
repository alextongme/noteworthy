require("dotenv").config();

const path = require("path");
const express = require("express");
const app = express();
const morgan = require("morgan");
const { PORT } = require("./constants");
const cookieParser = require("cookie-parser");
const passport = require("passport");
const { securityHeaders } = require("./middlewares/securityHeaders");

// ROUTES
const authRoute = require("./routes/auth");
const notesRoute = require("./routes/notes");
const notebooksRoute = require("./routes/notebooks");
const tagsRoute = require("./routes/tags");
const usersRoute = require("./routes/users");

const port = PORT || 3001;

// Render sits one proxy in front of the app; trust its X-Forwarded-For so
// req.ip is the visitor (the DEMO throttle counts per IP).
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Express 4 does not catch errors thrown in async handlers. Without this, one
// such error rejects a promise nobody handles and Node exits. Log it instead.
process.on("unhandledRejection", (reason) => {
    console.error("Unhandled rejection:", reason instanceof Error ? reason.stack : reason);
});

// MIDDLEWARE
app.use(securityHeaders);

// HEALTH CHECK: Render's health check and the alextong.me /work card (which
// wakes the sleeping free-plan server before a visitor clicks) call this. It
// answers without touching the database, and before the request logger so
// the checks don't fill the log.
app.get("/healthz", (req, res) => {
    res.set("Cache-Control", "no-store").type("text/plain").send("ok");
});

if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));
// Quill stores a pasted image inside the note as base64, so one photo passes
// express's 100 KB default. Kept at 2 MB because GET /api/notes sends every
// full body.
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize());

// GZIP COMPRESSION
const compression = require("compression");
app.use(compression());

// STATIC FILES (production: serve webpack build from dist/)
const distPath = path.join(__dirname, "..", "dist");
app.use(express.static(distPath, {
    maxAge: '7d',
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
        }
    }
}));

// API ROUTES
app.use("/api/auth", authRoute);
app.use("/api/notes", notesRoute);
app.use("/api/notebooks", notebooksRoute);
app.use("/api/tags", tagsRoute);
app.use("/api/user", usersRoute);

// An API path that doesn't exist gets a JSON 404, not the app's HTML page.
app.use("/api", (req, res) => {
    res.status(404).json({ error: "Not found" });
});

// SPA CATCH-ALL: serve index.html for all non-API routes
app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
});

// SERVER: listen only when run directly (`npm start`), so tests can import the app.
if (require.main === module) {
    app.listen(port, () => {
        console.log(`Server running on port ${port}`);
    });
}

module.exports = app;
