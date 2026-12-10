// Ownership checks shared by the routes. Every user shares one database, so
// any id that arrives in a request is checked against the logged-in user
// before it is read, changed or linked to.
const pool = require("./db");

async function ownsNotebook(notebookId, userId) {
    const { rows } = await pool.query(
        "SELECT 1 FROM notebooks WHERE id = $1 AND user_id = $2",
        [notebookId, userId]
    );
    return rows.length > 0;
}

async function ownsNote(noteId, userId) {
    const { rows } = await pool.query(
        "SELECT 1 FROM notes WHERE id = $1 AND user_id = $2",
        [noteId, userId]
    );
    return rows.length > 0;
}

module.exports = { ownsNotebook, ownsNote };
