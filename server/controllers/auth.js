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

// A new user, their first notebook (set as the default) and their first
// note, in one statement, so a failure part way never leaves a user with no
// notebook. Built like CREATE_GUEST in server/demo/guest.js: both ids are
// taken from their sequences first, and the foreign keys are checked when
// the whole statement ends.
const CREATE_USER = `
WITH new_user AS MATERIALIZED (
    SELECT nextval(pg_get_serial_sequence('users', 'id')) AS id
),
new_notebook AS MATERIALIZED (
    SELECT nextval(pg_get_serial_sequence('notebooks', 'id')) AS id
),
ins_user AS (
    INSERT INTO users (id, email, username, password, default_notebook_id)
    SELECT u.id, $1, $2, $3, nb.id
    FROM new_user u, new_notebook nb
    RETURNING id, username, email, first_name, last_name, default_notebook_id
),
ins_notebook AS (
    INSERT INTO notebooks (id, user_id, name)
    SELECT nb.id, u.id, $4
    FROM new_notebook nb, new_user u
),
ins_note AS (
    INSERT INTO notes (user_id, notebook_id, title, body)
    SELECT u.id, nb.id, $5, $6
    FROM new_user u, new_notebook nb
)
SELECT * FROM ins_user`;

const register = async (req, res) => {
    const { email, password } = req.body;
    try {
        const username = req.body.username || email.split('@')[0];
        const hashedPassword = await hash(password, 10);

        const { rows } = await db.query(CREATE_USER, [
            email,
            username,
            hashedPassword,
            "Your first notebook!",
            "Your first note!",
            '<p><span class="ql-font-monospace ql-size-huge">Your first message!</span></p>',
        ]);
        const user = rows[0];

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
