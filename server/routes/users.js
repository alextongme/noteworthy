const express = require("express");
const router = express.Router();
const pool = require("../db");
const { userAuth } = require("../middlewares/auth");
const { refuseDemoWrites } = require("../middlewares/demoReadOnly");
const { ownsNotebook } = require("../ownership");

router.use(userAuth);
router.use(refuseDemoWrites);

// UPDATE default notebook
router.patch("/", async (req, res) => {
    try {
        const { default_notebook_id } = req.body;

        if (!(await ownsNotebook(default_notebook_id, req.user.id))) {
            return res.status(404).json({ error: "Notebook not found" });
        }

        await pool.query(
            "UPDATE users SET default_notebook_id = $1, updated_at = now() WHERE id = $2",
            [default_notebook_id, req.user.id]
        );

        res.json({ success: true });
    } catch (error) {
        console.error(error.message);
        res.status(422).json({ error: error.message });
    }
});

module.exports = router;
