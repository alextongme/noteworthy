const pool = require("./db");
const { sendError } = require("./errors");

// The browser shrinks a picked image to at most 800px and sends it as a JPEG
// data URL, usually 40-120 KB. The cap leaves room for a large PNG without
// letting one cover approach express.json's 2 MB limit. SVG is refused: it
// can carry script, and a cover is served from this origin.
const MAX_COVER_LENGTH = 600000;
const COVER_PATTERN = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;

// A demo notebook's cover is one of the site's own demo photos, named by
// path in server/demo/template.json, so each guest doesn't store a copy.
// Only the template sets one: PUT accepts data URLs alone.
const DEMO_COVER = /^\/images\/demo\/[a-z0-9-]+\.jpg$/;

function parseCover(value) {
    if (typeof value !== "string" || value.length > MAX_COVER_LENGTH) return null;
    const match = COVER_PATTERN.exec(value);
    return match ? { type: match[1], data: match[2] } : null;
}

// GET, PUT and DELETE /:id/cover for one table. `owner` is the column holding
// the user's id; `format(id, userId)` returns the row the frontend reads.
// Covers are served at their own URL rather than inside the list JSON, so the
// sidebar and note list never download them, and the browser caches each one.
function coverRoutes(router, { table, owner, label, format }) {
    router.get("/:id/cover", async (req, res) => {
        try {
            const { rows } = await pool.query(
                `SELECT cover FROM ${table} WHERE id = $1 AND ${owner} = $2`,
                [req.params.id, req.user.id]
            );
            const stored = rows[0] && rows[0].cover;
            const cover = parseCover(stored);
            const demo = typeof stored === "string" && DEMO_COVER.test(stored);
            if (!cover && !demo) return res.status(404).json({ error: `${label} has no cover` });

            // The URL carries the cover's date, so a new cover gets a new URL.
            res.set("Cache-Control", "private, max-age=31536000, immutable");
            if (demo) return res.redirect(302, stored);
            res.type(cover.type).send(Buffer.from(cover.data, "base64"));
        } catch (error) {
            sendError(res, error);
        }
    });

    router.put("/:id/cover", async (req, res) => {
        try {
            const cover = req.body && req.body.cover;
            if (!parseCover(cover)) {
                return res.status(422).json({ error: "That image can't be used as a cover. Try a JPEG or PNG." });
            }

            const updated = await pool.query(
                `UPDATE ${table} SET cover = $1, cover_at = clock_timestamp()
                 WHERE id = $2 AND ${owner} = $3 RETURNING id`,
                [cover, req.params.id, req.user.id]
            );
            if (!updated.rows.length) return res.status(404).json({ error: `${label} not found` });

            res.json(await format(req.params.id, req.user.id));
        } catch (error) {
            sendError(res, error);
        }
    });

    router.delete("/:id/cover", async (req, res) => {
        try {
            const updated = await pool.query(
                `UPDATE ${table} SET cover = NULL, cover_at = NULL
                 WHERE id = $1 AND ${owner} = $2 RETURNING id`,
                [req.params.id, req.user.id]
            );
            if (!updated.rows.length) return res.status(404).json({ error: `${label} not found` });

            res.json(await format(req.params.id, req.user.id));
        } catch (error) {
            sendError(res, error);
        }
    });
}

module.exports = { coverRoutes, parseCover, MAX_COVER_LENGTH };
