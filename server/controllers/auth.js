const db = require("../db");
const { hash } = require("bcryptjs");
const { sign } = require("jsonwebtoken");
const { SECRET } = require("../constants");
const { createGuest, deleteExpiredGuests, createThrottle, GUEST_TTL_HOURS } = require("../demo/guest");
const { sendError } = require("../errors");

// A login lasts a week. Guests get a day (GUEST_TTL_HOURS).
const LOGIN_TTL = "7d";

// Read NODE_ENV each time: the tests set it after this file can load.
const cookieOptions = (extra) => ({
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    ...extra,
});

const allowGuest = createThrottle();

const register = async (req, res) => {
    const { email, password } = req.body;
    try {
        const username = req.body.username || email.split('@')[0];
        const hashedPassword = await hash(password, 10);

        const { rows } = await db.query(
            "INSERT INTO users(email, username, password) VALUES($1, $2, $3) RETURNING id, username, email, first_name, last_name, default_notebook_id",
            [email, username, hashedPassword]
        );

        const user = rows[0];

        // Create default notebook
        const nb = await db.query(
            "INSERT INTO notebooks(user_id, name) VALUES($1, $2) RETURNING id",
            [user.id, "Your first notebook!"]
        );
        const notebookId = nb.rows[0].id;

        // Set default notebook
        await db.query(
            "UPDATE users SET default_notebook_id = $1 WHERE id = $2",
            [notebookId, user.id]
        );
        user.default_notebook_id = notebookId;

        // Create default note
        await db.query(
            "INSERT INTO notes(user_id, notebook_id, title, body) VALUES($1, $2, $3, $4)",
            [user.id, notebookId, "Your first note!", '<p><span class="ql-font-monospace ql-size-huge">Your first message!</span></p>']
        );

        const token = sign({ id: user.id }, SECRET, { expiresIn: LOGIN_TTL });

        return res.status(201).cookie("token", token, cookieOptions()).json(user);
    } catch (error) {
        return sendError(res, error);
    }
};

const login = async (req, res) => {
    const user = req.user;
    const payload = { id: user.id };

    try {
        const token = sign(payload, SECRET, { expiresIn: LOGIN_TTL });

        // Fetch full user data
        const { rows } = await db.query(
            "SELECT id, username, email, first_name, last_name, default_notebook_id FROM users WHERE id = $1",
            [user.id]
        );

        return res.status(200).cookie("token", token, cookieOptions()).json(rows[0]);
    } catch (error) {
        return sendError(res, error);
    }
};

const session = async (req, res) => {
    try {
        const { rows } = await db.query(
            "SELECT id, username, email, first_name, last_name, default_notebook_id FROM users WHERE id = $1",
            [req.user.id]
        );

        if (!rows.length) {
            return res.status(401).json(null);
        }

        return res.status(200).json(rows[0]);
    } catch (error) {
        return sendError(res, error);
    }
};

// The DEMO button: a throwaway account with its own copy of the demo notes,
// so no visitor sees what another one wrote.
const guest = async (req, res) => {
    if (!allowGuest(req.ip)) {
        return res.status(429).json({ error: "Too many demo accounts were started recently. Please try again later." });
    }

    try {
        await deleteExpiredGuests();
    } catch (error) {
        console.error("Guest cleanup failed:", error.message);
    }

    try {
        const user = await createGuest();
        const token = sign({ id: user.id }, SECRET, { expiresIn: `${GUEST_TTL_HOURS}h` });

        return res.status(201).cookie("token", token, cookieOptions({
            maxAge: GUEST_TTL_HOURS * 60 * 60 * 1000,
        })).json(user);
    } catch (error) {
        console.error("Guest creation failed:", error.message);
        return res.status(500).json({ error: "Couldn't start the demo. Please try again." });
    }
};

const logout = async (req, res) => {
    try {
        return res.status(200).clearCookie("token", cookieOptions()).json({
            success: true,
            message: "Logged out successfully."
        });
    } catch (error) {
        return sendError(res, error);
    }
};

module.exports = {
    register,
    login,
    session,
    logout,
    guest
};
