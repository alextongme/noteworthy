# noteworthy
[![CI](https://github.com/alextongme/noteworthy/actions/workflows/ci.yml/badge.svg)](https://github.com/alextongme/noteworthy/actions/workflows/ci.yml)

## Live Demo
**https://noteworthy-zmkd.onrender.com**

Click **DEMO** on the login form to sign in as the demo user, with sample notes, notebooks and tags. It runs on Render's free plan, so the first load after a quiet spell takes about half a minute while the server wakes up. Works on a phone, a tablet or a desktop browser.

## Introduction
### Notes worthy for any moment.
- noteworthy originally started as a clone of the popular note taking app, [Evernote](https://www.evernote.com), but quickly became its own unique app. Influenced by design aspects from Mattia Astorino's Material theme and functional aspects from Evernote's note taking editor, noteworthy is a new note editor designed to make your daily note taking activities a simple and visually pleasant experience. Document your thoughts and your life, with noteworthy.

<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/home.png?raw=true"/>
</p>

## Initial Implementation Timeline
- 10 Days

## Features
### User Account Signup/Login
- Users can create accounts to save their notes, notebooks & tags.
- Users can login (if they have an account) and retrieve their saved data.
- Log out with ease.
- Visitors can also browse and see how the app works on a real account through the demo login button.

### Document with Notes
- Personalized welcome screen.
- Users can save notes and mark them down with specific formatting rules like indentation, fonts, sizes, colors, background colors, all with the click of one button.
- Users can also save photos, videos & links within each note.
- Notes save on their own a second after you stop typing, and when you click away or close the tab.

### Dark mode
- Switch between light and dark modes through the sidebar's Tongula Mode button, if your eyes need a rest or your writing creativity needs a bright boost. <br></br>
<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/darkMode.gif?raw=true" />
</p>

### Organize by Notebooks
- Choose which notebook you would like to store your note in, each note needs to be in a notebook.
- Users can easily change which notebook they are creating a new note on using the dropdown menu in the sidebar.
- Easily view all of your notes in a specific notebook by visiting the notebook index page through the sidebar and selecting the arrow next to your desired notebook.
- View notes' content in depth by clicking on the notebook title in the notebooks index page.
- Delete and rename notebooks with ease, using the dropdown menu button on the notebooks index page, located on each notebook row.
- Navigation changes if user has 0 notebooks.

### Organize by Tags
- Add tags to a note from the row under the editor: type a name and press Enter, or click the × on a tag to take it off. The Tags page in the sidebar lists your tags and the notes under each. <br></br>
<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/tags.gif?raw=true" />
</p>

## Featured Technologies Used
- React Quill
  - noteworthy uses the beautiful rich text editor, React Quill to markdown notes, which alllows users to save their notes with specific formatting rules so that their notes look exactly the way they want them to when they come back. React Quill and noteworthy allow users to save more than just text; videos, pictures & links are all savable filetypes.
- React Typist
  - On our landing page, in order to animate the title screen, I utilized the React Typist package to give the impression to the user that another person was typing on the screen.
- Javascript Time Ago
  - For documenting how "long ago," your note was last updated, I fed each note's `updated at` timestamp to the Javascript Time Ago technology to give users a more pleasant and readable timestamp.
  
## Major Technologies Used
### Frontend
- React
- React Router
- Redux

### Backend
- Node.js and Express
- PostgreSQL
- Passport with JSON Web Tokens, and bcrypt for passwords

### Testing
- Node's built-in test runner, run against [PGlite](https://pglite.dev) (PostgreSQL compiled to WebAssembly), so the tests need no database server
- GitHub Actions runs the tests and the production build on every push and pull request

The backend was first written in Ruby on Rails and later rebuilt in Node.js and Express.

### Hosting
- Render

## Getting Started
1. **Clone the repository:**

    ```bash
    git clone https://github.com/alextongme/noteworthy.git
    ```

2. **Install dependencies:**

    ```bash
    cd noteworthy
    npm install
    ```

3. **Create a PostgreSQL database, then set two environment variables:** `DATABASE_URL` (its connection string) and `JWT_SECRET` (any long random string).

4. **Create the tables and the demo data:**

    ```bash
    psql "$DATABASE_URL" -f server/database.sql
    ```

5. **Build the front end and start the server:**

    ```bash
    npm run build
    PORT=3000 npm start
    ```

6. **Visit [http://localhost:3000](http://localhost:3000) in your browser.**

## Running the Tests
```bash
npm test
```

The tests start the real Express app against an in-memory PostgreSQL database built from `server/database.sql`, so they need no `DATABASE_URL` and never touch a real database. They cover sign-up and login (the demo login included), creating, saving, moving and deleting notes, notebooks and tags, and that one user can never read or change another user's notes, notebooks or tags.

Front-end tests run in the same command: the Redux reducers that keep notes and tags in step, and the editor's tag row, rendered with `react-dom/server`. `tests/babel-register.js` compiles the `src/` files with the Babel presets webpack uses, so no browser or extra test framework is needed.

## Future Improvements
### Migrate to TypeScript
- Move codebase to TypeScript.

### Migrate to Modern React
- Use React hooks and ensure entire project is utilizing modern React principles.

### Convert Notebook Menu to Match Tag Menu Styling
- Use React hooks and ensure entire project is utilizing modern React principles.

### Sharing
- Allow users to share notes and collaborate in real-time.

## Screenshots
<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/userAuth.gif?raw=true"/>
</p>
<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/logout.gif?raw=true" />
</p>
<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/loginSplash.png?raw=true" />
</p>
<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/videosInEditor.gif?raw=true" />
</p>
<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/makeNoteInSpecificNB.gif?raw=true" />
</p>
<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/expandNb.gif?raw=true" />
</p>
<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/renameNb.gif?raw=true" />
</p>
<p align="center">
	<img width="800" src="https://github.com/alextongme/noteworthy/blob/f65d07b408232076691fc7e4df7a5a630a4377b0/app/assets/images/readme_images/noNotebooks.gif?raw=true" />
</p>

## Contributing
- Pull requests are always welcome. For major changes, please open an issue first to discuss what you would like to change.

## License
- MIT

## Contact
- Developer: Alex Tong
- [Email](alextongme@gmail.com)
- [LinkedIn](https://linkedin.com/in/alextongme)

### Links
- https://guides.rubyonrails.org/getting_started.html#mvc-and-you
