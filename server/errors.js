// Answers a request that failed on a database error without sending the
// database's own words to the browser, and logs only the error's code and
// message: a pg error's detail can hold the row's values (an email, a
// password hash).
function sendError(res, error) {
    const where = res.req ? `${res.req.method} ${res.req.originalUrl}` : "request";
    console.error(`${where} failed:`, error.code || "", error.message);

    const code = String(error.code || "");
    if (code === "22001") return res.status(422).json({ error: "That's too long." });
    if (code === "23505") return res.status(422).json({ error: "That already exists." });
    if (code.startsWith("22") || code.startsWith("23")) {
        return res.status(422).json({ error: "That can't be saved." });
    }
    return res.status(500).json({ error: "Something went wrong. Please try again." });
}

module.exports = { sendError };
