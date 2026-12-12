const crypto = require("crypto");
const db = require("../db");
const template = require("./template.json");

// How long a guest lasts. The login cookie and the token expire at the same
// age, and older guests are deleted on the next DEMO click.
const GUEST_TTL_HOURS = 24;

// Creates a guest user with its own copy of the demo template, in one
// statement so it needs no transaction (and so it runs on PGlite in tests).
//
// Every id is taken from its sequence first (the MATERIALIZED CTEs, one
// nextval per row), so the inserts can point at each other without reading
// rows a sibling CTE inserted, which Postgres does not allow. The foreign keys
// are checked when the whole statement ends, so the user can name its default
// notebook before that notebook row exists.
const CREATE_GUEST = `
WITH tpl AS (SELECT $1::jsonb AS j),
new_user AS MATERIALIZED (
    SELECT nextval(pg_get_serial_sequence('users', 'id')) AS id
),
nb AS MATERIALIZED (
    SELECT nextval(pg_get_serial_sequence('notebooks', 'id')) AS id,
           e->>'name' AS name, e->>'cover' AS cover,
           e->>'created_ago' AS created_ago, e->>'updated_ago' AS updated_ago
    FROM tpl, jsonb_array_elements(tpl.j->'notebooks') AS e
),
nt AS MATERIALIZED (
    SELECT nextval(pg_get_serial_sequence('notes', 'id')) AS id,
           e->>'notebook' AS notebook, e->>'title' AS title, e->>'body' AS body,
           e->>'created_ago' AS created_ago, e->>'updated_ago' AS updated_ago
    FROM tpl, jsonb_array_elements(tpl.j->'notes') AS e
),
tg AS MATERIALIZED (
    SELECT nextval(pg_get_serial_sequence('tags', 'id')) AS id, name
    FROM tpl, jsonb_array_elements_text(tpl.j->'tags') AS name
),
ins_user AS (
    INSERT INTO users (id, username, email, password, first_name, last_name, default_notebook_id, is_guest)
    SELECT u.id, $2, $3, '!', tpl.j->'user'->>'first_name', tpl.j->'user'->>'last_name',
           (SELECT nb.id FROM nb WHERE nb.name = tpl.j->'user'->>'default_notebook'), true
    FROM new_user u, tpl
    RETURNING id, username, email, first_name, last_name, default_notebook_id
),
ins_notebooks AS (
    INSERT INTO notebooks (id, user_id, name, cover, cover_at, created_at, updated_at)
    SELECT nb.id, u.id, nb.name, nb.cover, CASE WHEN nb.cover IS NOT NULL THEN now() END,
           now() - nb.created_ago::interval, now() - nb.updated_ago::interval
    FROM nb, new_user u
),
ins_notes AS (
    INSERT INTO notes (id, user_id, notebook_id, title, body, created_at, updated_at)
    SELECT nt.id, u.id, nb.id, nt.title, nt.body, now() - nt.created_ago::interval, now() - nt.updated_ago::interval
    FROM nt JOIN nb ON nb.name = nt.notebook, new_user u
),
ins_tags AS (
    INSERT INTO tags (id, author_id, name)
    SELECT tg.id, u.id, tg.name
    FROM tg, new_user u
),
ins_note_tags AS (
    INSERT INTO note_tags (note_id, tag_id)
    SELECT nt.id, tg.id
    FROM tpl, jsonb_array_elements(tpl.j->'note_tags') AS link
    JOIN nt ON nt.title = link->>0
    JOIN tg ON tg.name = link->>1
)
SELECT * FROM ins_user`;

async function createGuest() {
    // Random, so nobody can sign up first with the address a guest will get.
    const handle = `guest_${crypto.randomBytes(8).toString("hex")}`;
    const { rows } = await db.query(CREATE_GUEST, [
        JSON.stringify(template),
        handle,
        `${handle}@guest.invalid`,
    ]);
    return rows[0];
}

// Deleting a user cascades to its notebooks, notes, tags and note_tags.
async function deleteExpiredGuests() {
    await db.query(
        `DELETE FROM users WHERE is_guest AND created_at < now() - make_interval(hours => $1)`,
        [GUEST_TTL_HOURS]
    );
}

// Each guest is about 80 rows, made without a login, so creation is limited
// per IP and in total. The counts live in memory: a restart forgets them,
// which is fine for a free single-instance server.
const WINDOW_MS = 60 * 60 * 1000;
const PER_IP_LIMIT = 10;
const TOTAL_LIMIT = 60;

// The login limit passes total: Infinity, and so may be fed many IPs at
// once: the total isn't tracked then, quiet IPs are forgotten once per
// window rather than on every call, and the oldest IP is dropped past MAX_IPS.
const MAX_IPS = 50000;

function createThrottle({ perIp = PER_IP_LIMIT, total = TOTAL_LIMIT, windowMs = WINDOW_MS, now = Date.now } = {}) {
    const byIp = new Map();
    let all = [];
    let lastSweep = -Infinity;

    // Returns true and counts the attempt when it is allowed.
    return function allow(ip) {
        const t = now();
        const recent = (times) => times.filter((time) => time > t - windowMs);

        if (t - lastSweep >= windowMs) {
            for (const [key, times] of byIp) {
                if (!recent(times).length) byIp.delete(key);
            }
            lastSweep = t;
        }
        if (Number.isFinite(total)) all = recent(all);

        const mine = recent(byIp.get(ip) || []);
        if (mine.length >= perIp || all.length >= total) return false;

        mine.push(t);
        if (!byIp.has(ip) && byIp.size >= MAX_IPS) byIp.delete(byIp.keys().next().value);
        byIp.set(ip, mine);
        if (Number.isFinite(total)) all.push(t);
        return true;
    };
}

module.exports = { createGuest, deleteExpiredGuests, createThrottle, GUEST_TTL_HOURS };
