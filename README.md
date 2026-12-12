# noteworthy

[![CI](https://github.com/alextongme/noteworthy/actions/workflows/ci.yml/badge.svg)](https://github.com/alextongme/noteworthy/actions/workflows/ci.yml)

*Notes worthy for any moment.* A rich text note editor with notebooks, tags, a dark mode and autosave, built with React, Redux, Express and PostgreSQL.

**Live demo: https://noteworthy.alextong.me**

![noteworthy's editor: the sidebar with colored icons, the list of notes with its search box, and the Welcome note open with its headings, the formatting toolbar and a tutorial tag](./docs/app.jpg)

Click **DEMO** on the login form to sign in as the demo user, with sample notes, notebooks and tags. Works on a phone, a tablet or a desktop browser.

noteworthy started as a clone of [Evernote](https://www.evernote.com) and became its own app. It takes design cues from Mattia Astorino's Material theme and editing cues from Evernote's note editor, to make daily note taking simple and pleasant.

## Features

### Accounts
- Sign up to save your notes, notebooks and tags, log in to get them back, and log out.
- Visitors can try the app on a real account with the demo login button.

### Notes
- A personalized welcome screen.
- Format notes with one click: headings, checklists, indentation, fonts, sizes, colors and background colors. Tick a checklist item and it is crossed out.
- Add photos, videos and links inside a note.
- Notes save on their own a second after you stop typing, and when you click away or close the tab.
- A word count shows while you write.
- Deleting a note asks first, since it can't be undone.

### Search
- The search box above the note list filters it as you type, by title and text. Several words find notes that have all of them. Press Escape to clear it.

### Dark mode
- Switch between light and dark through the sidebar's **Tongula Mode** button.

![noteworthy in dark mode, with the Keyboard Shortcuts note open and its heading in purple](./docs/dark.jpg)

### Notebooks
- Every note lives in a notebook. Pick the notebook for a new note from the dropdown in the sidebar.
- The notebooks page lists every notebook. Select the arrow next to one to see its notes, or its title to read them in full.
- Rename or delete a notebook from the menu on its row.
- The navigation changes when you have no notebooks.

### Tags
- Add tags from the row under the editor: type a name and press Enter, or click the × on a tag to remove it. The Tags page lists your tags and the notes under each.

![noteworthy's landing page: "Notes worthy for any moment." beside a low-poly lion, with Sign up and Try the demo buttons](./docs/home.jpg)

## How it works

Autosave is the part that had to be right, because a lost note is the one thing a note app can't do. Each open note gets a `NoteSaver` ([`src/state/util/noteSaver.js`](./src/state/util/noteSaver.js)):

- **One save in flight at a time.** Text typed while a save is on its way waits for it, so an older save can never land after a newer one. Nothing counts as saved until the server says so.
- **Retries for a failed save.** A save that fails on the network, hits the rate limit or gets a server error is retried after 5, 10 and 20 seconds before the editor reports an error, so a dropped connection or a brief outage doesn't lose the edit. It was built for Render's free plan, which answered 502 for about 30 seconds while it woke.
- **Saving on close.** When the tab is hidden or closed, unsaved text goes out as a `keepalive` request, which can outlive the page. Browsers refuse keepalive bodies past 64 KB in total, so if a bigger save is still on its way, the page asks before it closes.

## Built with

- **Front end:** React, React Router and Redux
- **Back end:** Node.js and Express, PostgreSQL, and Passport with JSON Web Tokens, with bcrypt for passwords
- **Editor:** [React Quill](https://github.com/zenoamaro/react-quill), a rich text editor that keeps each note's formatting, pictures, videos and links
- **Landing page:** React Typist, to type the title out as if someone were at the keyboard
- **Timestamps:** Javascript Time Ago, which turns each note's `updated_at` into "Updated just now"
- **Hosting:** Vercel (the page and its scripts from Vercel's CDN, the Express API as one serverless function) and Neon for PostgreSQL

The backend was first written in Ruby on Rails and later rebuilt in Node.js and Express.

## Run it locally

```bash
git clone https://github.com/alextongme/noteworthy.git && cd noteworthy
npm install && npm run dev:local
```

Then open http://localhost:3001. This needs no database server: it runs on [PGlite](https://pglite.dev), PostgreSQL compiled to WebAssembly, in memory, so DEMO, sign up and login all work and a restart starts again from the demo data.

To run it against your own PostgreSQL instead, set `DATABASE_URL` (its connection string) and `JWT_SECRET` (any long random string). The app asks for SSL whenever `DATABASE_URL` is set, so for a local database without SSL, end the connection string with `?sslmode=disable`.

```bash
psql "$DATABASE_URL" -f server/database.sql
npm run build && cp -r public/images public/fonts dist/
PORT=3000 npm start
```

The `psql` line creates the tables and the demo data, and the `cp` puts the images and fonts where the server looks for them. Then open http://localhost:3000.

## Tests

```bash
npm test
```

The tests start the real Express app against an in-memory PostgreSQL database ([PGlite](https://pglite.dev), PostgreSQL compiled to WebAssembly) built from `server/database.sql`, so they need no `DATABASE_URL` and never touch a real database. They cover sign-up and login (the demo login included), creating, saving, moving and deleting notes, notebooks and tags, and that one user can never read or change another user's notes, notebooks or tags.

Front-end tests run in the same command: the Redux reducers that keep notes and tags in step, the editor's tag row (rendered with `react-dom/server`), the note search and word count, and a check that the editor keeps every format the demo notes use. That last one is there because Quill silently drops any format the editor doesn't list, and the next save stores the note without it. `tests/babel-register.js` compiles the `src/` files with the Babel presets webpack uses, so no browser or extra test framework is needed. GitHub Actions runs the tests and the production build on every push and pull request.

## Status

Live. The first version was built in 10 days. Still to do:

- Move the codebase to TypeScript.
- Move the remaining class components to hooks and modern React.
- Restyle the notebook menu to match the tag menu.
- Sharing: let users share notes and edit them together in real time.

Pull requests are welcome. For a major change, please open an issue first.

## License

[MIT](./LICENSE)

---

Built by [Alex Tong](https://alextong.me/?utm_source=github&utm_medium=bio&utm_campaign=evergreen&utm_content=footer). [Email](mailto:alextongme@gmail.com) · [LinkedIn](https://www.linkedin.com/in/alextongme)
