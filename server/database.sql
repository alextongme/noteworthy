-- Noteworthy Schema (idempotent — safe to run multiple times)

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    default_notebook_id INTEGER,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- The signup form sends the whole email as the username, so username was
-- VARCHAR(50) on databases made before 2026-12-10 and an email over 50
-- characters couldn't sign up. Widening a varchar changes only the table's
-- definition, not its rows, and does nothing once it is 255.
ALTER TABLE users ALTER COLUMN username TYPE VARCHAR(255);

CREATE TABLE IF NOT EXISTS notebooks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add FK for default_notebook_id after notebooks table exists
DO $$ BEGIN
    ALTER TABLE users ADD CONSTRAINT fk_default_notebook
        FOREIGN KEY (default_notebook_id) REFERENCES notebooks(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS notes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notebook_id INTEGER NOT NULL REFERENCES notebooks(id) ON DELETE CASCADE,
    title VARCHAR(255),
    body TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tags (
    id SERIAL PRIMARY KEY,
    author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(author_id, name)
);

CREATE TABLE IF NOT EXISTS note_tags (
    id SERIAL PRIMARY KEY,
    note_id INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(note_id, tag_id)
);

-- Cover images for the Notebooks and Tags card grids: a data URL the browser
-- has already shrunk, and when it was set (the image's URL carries it, so a
-- new cover is never served from the browser's cache of the old one).
ALTER TABLE notebooks ADD COLUMN IF NOT EXISTS cover TEXT;
ALTER TABLE notebooks ADD COLUMN IF NOT EXISTS cover_at TIMESTAMPTZ;
ALTER TABLE tags ADD COLUMN IF NOT EXISTS cover TEXT;
ALTER TABLE tags ADD COLUMN IF NOT EXISTS cover_at TIMESTAMPTZ;

-- Guests: each DEMO click makes a user with is_guest = true and a copy of
-- server/demo/template.json. Guests older than 24 hours are deleted by this
-- column. CREATE TABLE IF NOT EXISTS never changes a table that exists, so
-- the column is added here.
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT false;

-- User 1 was the shared demo account that every DEMO click logged into. It
-- stays so that id 1 is never reused, but it cannot log in: the server refuses
-- it, and on a new database its password is not a bcrypt hash. The demo
-- content now lives in server/demo/template.json.
INSERT INTO users (username, email, password, first_name, last_name)
VALUES ('demo', 'demo@gmail.com', '!', 'Demo', 'User')
ON CONFLICT (email) DO NOTHING;
