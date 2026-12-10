const express = require("express");
const router = express.Router();
const pool = require("../db");
const { userAuth } = require("../middlewares/auth");
const { refuseDemoWrites } = require("../middlewares/demoReadOnly");
const { ownsNote } = require("../ownership");
const { numericId } = require("../middlewares/numericId");

router.use(userAuth);
router.use(refuseDemoWrites);
router.param("id", numericId("Tag"));

// Helper: format one of the user's tags with note_ids for the frontend.
// Returns null when the tag is missing or someone else's.
async function formatTag(tagId, userId) {
    const tagRes = await pool.query(
        "SELECT id, name, author_id, created_at, updated_at FROM tags WHERE id = $1 AND author_id = $2",
        [tagId, userId]
    );
    const tag = tagRes.rows[0];
    if (!tag) return null;

    const notesRes = await pool.query(
        `SELECT nt.note_id FROM note_tags nt
         JOIN notes n ON n.id = nt.note_id
         WHERE nt.tag_id = $1 AND n.user_id = $2`,
        [tagId, userId]
    );
    tag.note_ids = notesRes.rows.map(r => r.note_id);

    return tag;
}

// GET all tags for current user
router.get("/", async (req, res) => {
    try {
        const { rows } = await pool.query(
            "SELECT id FROM tags WHERE author_id = $1 ORDER BY name ASC",
            [req.user.id]
        );

        const result = {};
        for (const row of rows) {
            const tag = await formatTag(row.id, req.user.id);
            result[tag.id] = tag;
        }

        res.json(result);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: error.message });
    }
});

// CREATE tag (or add existing tag to note)
router.post("/", async (req, res) => {
    try {
        const { note_id } = req.body.tag || req.body;
        const name = String((req.body.tag || req.body).name || "").trim();
        if (!name) return res.status(422).json({ error: "Tag name is required" });

        if (note_id && !(await ownsNote(note_id, req.user.id))) {
            return res.status(404).json({ error: "Note not found" });
        }

        // Check if tag already exists for this user
        let tagRes = await pool.query(
            "SELECT id FROM tags WHERE author_id = $1 AND name = $2",
            [req.user.id, name]
        );

        let tagId;
        if (tagRes.rows.length) {
            tagId = tagRes.rows[0].id;
        } else {
            const newTag = await pool.query(
                "INSERT INTO tags (author_id, name) VALUES($1, $2) RETURNING id",
                [req.user.id, name]
            );
            tagId = newTag.rows[0].id;
        }

        // Create note_tag association if note_id provided
        if (note_id) {
            await pool.query(
                "INSERT INTO note_tags (note_id, tag_id) VALUES($1, $2) ON CONFLICT DO NOTHING",
                [note_id, tagId]
            );
        }

        const tag = await formatTag(tagId, req.user.id);
        res.status(201).json(tag);
    } catch (error) {
        console.error(error.message);
        res.status(422).json({ error: error.message });
    }
});

// DELETE tag entirely
router.delete("/:id", async (req, res) => {
    try {
        const tagData = req.body.tag || req.body;

        // If note_id is provided, just remove the note-tag association
        if (tagData && tagData.note_id) {
            if (!(await formatTag(req.params.id, req.user.id))) {
                return res.status(404).json({ error: "Tag not found" });
            }

            await pool.query(
                "DELETE FROM note_tags WHERE tag_id = $1 AND note_id = $2",
                [req.params.id, tagData.note_id]
            );

            const tag = await formatTag(req.params.id, req.user.id);
            return res.json(tag);
        }

        // Otherwise delete the tag entirely
        const deleted = await pool.query(
            "DELETE FROM tags WHERE id = $1 AND author_id = $2 RETURNING id",
            [req.params.id, req.user.id]
        );
        if (!deleted.rows.length) return res.status(404).json({ error: "Tag not found" });

        res.json({ id: parseInt(req.params.id) });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
