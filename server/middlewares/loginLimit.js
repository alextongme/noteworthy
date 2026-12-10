const { isIPv6 } = require("net");
const { createThrottle } = require("../demo/guest");

// Each login attempt costs a bcrypt compare, so guessing passwords is slow
// but was never stopped. Attempts are counted per IP only: a total cap would
// let one attacker lock everyone out. It runs before the validator, so a
// refused attempt never reaches bcrypt.
const LOGIN_ATTEMPTS = 20;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

// One home or server usually holds a whole IPv6 /64, so its first four groups
// count as one address. "::ffff:1.2.3.4" is the IPv4 visitor 1.2.3.4.
function ipKey(ip) {
    if (typeof ip !== "string" || !isIPv6(ip)) return String(ip);
    if (/^::ffff:\d+\.\d+\.\d+\.\d+$/i.test(ip)) return ip.slice(7);

    // A trailing dotted IPv4 ("::5:6:1.2.3.4") fills two groups.
    const groups = (part) => (part ? part.split(":").flatMap((g) => (g.includes(".") ? ["0", "0"] : [g])) : []);
    const [head, tail] = ip.split("%")[0].toLowerCase().split("::");
    const left = groups(head);
    const right = tail === undefined ? [] : groups(tail);
    const full = [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
    return full.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":") + "::/64";
}

function createLoginLimit({ perIp = LOGIN_ATTEMPTS, windowMs = LOGIN_WINDOW_MS, now } = {}) {
    const allow = createThrottle({ perIp, total: Infinity, windowMs, now });

    return function loginLimit(req, res, next) {
        if (allow(ipKey(req.ip))) return next();
        return res.status(429).json({ error: "Too many login attempts. Please try again in a few minutes." });
    };
}

module.exports = { createLoginLimit, ipKey, LOGIN_ATTEMPTS };
