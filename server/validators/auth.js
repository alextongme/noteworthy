const { check } = require("express-validator");
const db = require("../db");
const { compare } = require("bcryptjs");
const { DEMO_USER_ID } = require("../constants");

// One answer for an unknown email and a wrong password, so the login form
// can't be used to find out who has an account.
const LOGIN_FAILED = "Wrong email or password.";

// Emails are stored lower-cased. Rows saved before that may not be, so
// lookups compare both sides lower-cased.
const FIND_BY_EMAIL = "SELECT * FROM users WHERE lower(email) = lower($1)";

// EMAIL
// isString() first: express-validator checks each item of an array, so
// {"email": ["a@b.co"]} would pass isEmail() and reach the controller as an array.
const validEmail = check("email")
    .isString().withMessage('Email must be a valid email.').bail()
    .customSanitizer((value) => value.trim().toLowerCase())
    .isEmail().withMessage('Email must be a valid email.').bail()
    .custom(async (value) => {
        const {rows} = await db.query(FIND_BY_EMAIL, [value]);

        if (rows.length) {
            throw new Error('There is an existing user with this email already.')
        };
    });

// USERNAME
const usernameExists = check("username").custom(async (value) => {
    const {rows} = await db.query("SELECT * FROM users WHERE username = $1", [value]);

    if (rows.length) {
        throw new Error('There is an existing user with this username already.')
    };
});

const validUsername = check("username").isLength({min: 4, max: 24}).withMessage('Username must be between 4 and 24 characters');

// PASSWORD
// bcrypt reads only the first 72 bytes, so that's the cap.
const validPassword = check("password").isLength({min: 6, max: 72}).withMessage('Password must be between 6 and 72 characters');

// LOGIN — look up by email (frontend sends email + password)
const validLoginFields = check("email").isString().withMessage(LOGIN_FAILED).bail().custom(async (value, {req}) => {
    const user = await db.query(FIND_BY_EMAIL, [value.trim()]);

    if (!user.rows.length) {
        throw new Error(LOGIN_FAILED);
    };

    // The old shared demo account and the per-visitor guests have no usable
    // password; the DEMO button is the way in.
    if (user.rows[0].id === DEMO_USER_ID || user.rows[0].is_guest) {
        throw new Error("Use the DEMO button to try Noteworthy.");
    };

    const { password } = req.body;
    if (typeof password !== "string" || !(await compare(password, user.rows[0].password))) {
        throw new Error(LOGIN_FAILED);
    };

    req.user = user.rows[0];
});

// USERNAME (optional — only validated if provided)
const optionalUsernameExists = check("username").optional().custom(async (value) => {
    const {rows} = await db.query("SELECT * FROM users WHERE username = $1", [value]);
    if (rows.length) {
        throw new Error('There is an existing user with this username already.')
    };
});

module.exports = {
    userValidation: [validEmail, optionalUsernameExists, validPassword],
    loginValidation: [validLoginFields]
};
