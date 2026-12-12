#!/usr/bin/env bash
# Vercel's build command (vercel.json). Vercel runs `npm install` itself first.
set -o errexit

npm run build

# Copy public assets (images, fonts, robots.txt, sitemap.xml) into dist/, which
# Vercel serves from its CDN. A file in dist/ is served as itself; without
# these two, /robots.txt and /sitemap.xml came back as the app's HTML page.
# Vercel serves dist/404.html, with a 404 status, for any path that matches no
# file. Without it, made-up paths came back as the app's page with a 200.
cp -r public/images dist/images
cp -r public/fonts dist/fonts
cp public/robots.txt public/sitemap.xml public/404.html dist/

# Database schema + seed. bin/migrate.js runs only for production builds.
node bin/migrate.js
