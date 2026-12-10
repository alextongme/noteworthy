const { DEMO_USER_ID } = require("../constants");

// The seeded demo account (user 1) was shared by every visitor, so anything
// one visitor wrote into it was shown to the next. Refuse every write by it.
const WRITES = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function refuseDemoWrites(req, res, next) {
    if (req.user && req.user.id === DEMO_USER_ID && WRITES.has(req.method)) {
        return res.status(403).json({ error: "The shared demo account is read-only." });
    }
    next();
}

module.exports = { refuseDemoWrites };
