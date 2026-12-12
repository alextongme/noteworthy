// Security headers, set by hand. script-src allows only the bundle and the
// Font Awesome kit (which loads more from ka-f), so index.html has no inline
// script or onload handler. There is no default-src: demo notes embed YouTube,
// and fonts and styles come from Google and Font Awesome.
//
// On Vercel the pages and the bundle come from the CDN, not Express, so
// vercel.json sets the same headers there. A test keeps its copy of CSP equal
// to this one.
const CSP =
    "script-src 'self' https://kit.fontawesome.com https://ka-f.fontawesome.com; " +
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'";

function securityHeaders(req, res, next) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Content-Security-Policy", CSP);
    if (process.env.NODE_ENV === "production") {
        res.setHeader("Strict-Transport-Security", "max-age=31536000");
    }
    next();
}

module.exports = { securityHeaders, CSP };
