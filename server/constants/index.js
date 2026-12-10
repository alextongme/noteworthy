const { config } = require("dotenv");
config();

module.exports = {
    PORT: process.env.PORT,
    SERVER_URL: process.env.SERVER_URL,
    CLIENT_URL: process.env.CLIENT_URL,
    SECRET: process.env.JWT_SECRET || process.env.SECRET,
    // The account the seed in database.sql fills. Everyone used to log into it
    // through the DEMO button, so it is read-only.
    DEMO_USER_ID: 1,
}
