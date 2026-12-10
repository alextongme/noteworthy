const { check } = require("express-validator");
const db = require("../db");
const { compare } = require("bcryptjs");
const { DEMO_USER_ID } = require("../constants");

// EMAIL
// isString() first: express-validator checks each item of an array, so
// {"email": ["a@b.co"]} would pass isEmail() and reach the controller as an array.
const validEmail = check("email")
    .isString().withMessage('Email must be a valid email.').bail()
    .isEmail().withMessage('Email must be a valid email.').bail()
    .custom(async (value) => {
        const {rows} = await db.query("SELECT * FROM users WHERE email = $1", [value]);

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
const validPassword = check("password").isLength({min: 6, max: 15}).withMessage('Password must be between 6 and 15 characters');

// LOGIN — look up by email (frontend sends email + password)
const validLoginFields = check("email").isString().withMessage("User does not exist").bail().custom(async (value, {req}) => {
    const user = await db.query("SELECT * FROM users WHERE email = $1", [value]);

    if (!user.rows.length) {
        throw new Error("User does not exist");
    };

    // The old shared demo account and the per-visitor guests have no usable
    // password; the DEMO button is the way in.
    if (user.rows[0].id === DEMO_USER_ID || user.rows[0].is_guest) {
        throw new Error("Use the DEMO button to try Noteworthy.");
    };

    const validPassword = await compare(req.body.password, user.rows[0].password);
    if(!validPassword) {
        throw new Error("Wrong password.");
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
