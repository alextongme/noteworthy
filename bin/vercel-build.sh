#!/usr/bin/env bash
# Vercel's build command (vercel.json). Vercel runs `npm install` itself first.
set -o errexit

npm run build

# Copy public assets (images, fonts) into dist/, which Vercel serves from its CDN
cp -r public/images dist/images
cp -r public/fonts dist/fonts

# Database schema + seed. bin/migrate.js runs only for production builds.
node bin/migrate.js
