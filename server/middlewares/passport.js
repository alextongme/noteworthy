const passport = require("passport");
const { Strategy } = require("passport-jwt");
const { SECRET } = require("../constants");
const db = require("../db");

const cookieExtractor = (req) => {
    let token = null;
    if (req && req.cookies) {
        token = req.cookies["token"];
        return token;
    }
}

const opts = {
    secretOrKey: SECRET,
    jwtFromRequest: cookieExtractor,
    // Logins used to get tokens that never expired. A token older than a
    // week is refused, whatever it says.
    jsonWebTokenOptions: { maxAge: "7d" },
}

passport.use(
    new Strategy(opts, async ({id}, done) => {
        try {
            const { rows } = await db.query(
                "SELECT id, email, username, first_name, last_name, default_notebook_id FROM users WHERE id = $1", [id]
            )

            if (!rows.length) {
                throw new Error("401 not authorized.")
            }

            const user = rows[0];

            return await done(null, user);
        } catch (error) {
            console.error(error.message);
            done(null, false);
        }
    })
)