// Security headers, set by hand. The CSP holds only rules that can't break
// the page: a script-src rule would first need the inline onload handlers
// in index.html replaced, and can only be checked on the live site.
function securityHeaders(req, res, next) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
        "Content-Security-Policy",
        "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'"
    );
    if (process.env.NODE_ENV === "production") {
        res.setHeader("Strict-Transport-Security", "max-age=31536000");
    }
    next();
}

module.exports = { securityHeaders };
