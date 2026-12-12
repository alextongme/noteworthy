// Vercel runs every file in api/ as a function. vercel.json sends /api/* and
// /healthz here; the pages, the bundle and the images come from dist/ on the CDN.
module.exports = require("../server/app");
