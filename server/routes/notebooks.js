const express = require("express");
const router = express.Router();
const pool = require("../db");
const { userAuth } = require("../middlewares/auth");
const { refuseDemoWrites } = require("../middlewares/demoReadOnly");
const { numericId } = require("../middlewares/numericId");

router.use(userAuth);
router.use(refuseDemoWrites);
router.param("id", numericId("Notebook"));

// One query for all of a user's notebooks (or one of them), each with the ids
// of its notes, newest first, in the shape the frontend reads.
const NOTEBOOKS_SQL = `
    SELECT nb.id, nb.name, nb.created_at, nb.updated_at,
           COALESCE((
               SELECT json_agg(n.id ORDER BY n.updated_at DESC)
               FROM notes n
               WHERE n.notebook_id = nb.id AND n.user_id = nb.user_id
           ), '[]') AS note_ids,
           json_build_array(nb.user_id) AS user_ids
    FROM notebooks nb
    WHERE nb.user_id = $1`;

// One of the user's notebooks, or null when it is missing or someone else's.
async function formatNotebook(notebookId, userId) {
    const { rows } = await pool.query(`${NOTEBOOKS_SQL} AND nb.id = $2`, [userId, notebookId]);
    return rows[0] || null;
}

// GET all notebooks for current user
router.get("/", async (req, res) => {
    try {
        const { rows } = await pool.query(`${NOTEBOOKS_SQL} ORDER BY nb.created_at ASC`, [req.user.id]);

        const result = {};
        for (const notebook of rows) result[notebook.id] = notebook;

        res.json(result);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: error.message });
    }
});

// GET single notebook
router.get("/:id", async (req, res) => {
    try {
        const notebook = await formatNotebook(req.params.id, req.user.id);
        if (!notebook) return res.status(404).json({ error: "Notebook not found" });
        res.json(notebook);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: error.message });
    }
});

// CREATE notebook
router.post("/", async (req, res) => {
    try {
        const { name } = req.body.notebook || req.body;

        const { rows } = await pool.query(
            "INSERT INTO notebooks (user_id, name) VALUES($1, $2) RETURNING id",
            [req.user.id, name]
        );

        const notebook = await formatNotebook(rows[0].id, req.user.id);
        res.status(201).json(notebook);
    } catch (error) {
        console.error(error.message);
        res.status(422).json({ error: error.message });
    }
});

// UPDATE notebook
router.patch("/:id", async (req, res) => {
    try {
        const { name } = req.body.notebook || req.body;

        const updated = await pool.query(
            "UPDATE notebooks SET name = $1, updated_at = now() WHERE id = $2 AND user_id = $3 RETURNING id",
            [name, req.params.id, req.user.id]
        );
        if (!updated.rows.length) return res.status(404).json({ error: "Notebook not found" });

        const notebook = await formatNotebook(req.params.id, req.user.id);
        res.json(notebook);
    } catch (error) {
        console.error(error.message);
        res.status(422).json({ error: error.message });
    }
});

// DELETE notebook
router.delete("/:id", async (req, res) => {
    try {
        // Return the notebook with note_ids so frontend can clean up
        const notebook = await formatNotebook(req.params.id, req.user.id);
        if (!notebook) return res.status(404).json({ error: "Notebook not found" });

        await pool.query(
            "DELETE FROM notebooks WHERE id = $1 AND user_id = $2",
            [req.params.id, req.user.id]
        );

        res.json(notebook);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
