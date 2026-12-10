// Ids in the database are Postgres integers. An id like "abc" or "1.5" would
// make Postgres throw, and the route would answer 500 for what is really a
// missing record. Answer 404 before the query runs.
const MAX_INT = 2147483647;

function numericId(label) {
    return (req, res, next, id) => {
        if (/^\d+$/.test(id) && Number(id) <= MAX_INT) return next();
        res.status(404).json({ error: `${label} not found` });
    };
}

module.exports = { numericId };
