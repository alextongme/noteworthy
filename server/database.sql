-- Noteworthy Schema (idempotent — safe to run multiple times)

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    default_notebook_id INTEGER,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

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

-- Seed: demo user (password: "123456") — skips if already exists
INSERT INTO users (username, email, password, first_name, last_name)
VALUES ('demo', 'demo@gmail.com', '$2a$10$yKP7ClcQwd/5bKhgZdolbOENgUwaP8/3R.MFD5BjJp4FVafBCNgMe', 'Demo', 'User')
ON CONFLICT (email) DO NOTHING;

-- Seed notebooks (only if demo user has none)
INSERT INTO notebooks (user_id, name)
SELECT 1, 'Getting Started'
WHERE NOT EXISTS (SELECT 1 FROM notebooks WHERE user_id = 1 AND name = 'Getting Started');

INSERT INTO notebooks (user_id, name)
SELECT 1, 'Inspiration'
WHERE NOT EXISTS (SELECT 1 FROM notebooks WHERE user_id = 1 AND name = 'Inspiration');

INSERT INTO notebooks (user_id, name)
SELECT 1, 'Work Projects'
WHERE NOT EXISTS (SELECT 1 FROM notebooks WHERE user_id = 1 AND name = 'Work Projects');

-- Set default notebook
UPDATE users SET default_notebook_id = (SELECT id FROM notebooks WHERE user_id = 1 AND name = 'Getting Started' LIMIT 1)
WHERE id = 1 AND default_notebook_id IS NULL;

-- Seed notes for "Getting Started" notebook
INSERT INTO notes (user_id, notebook_id, title, body)
SELECT 1,
    (SELECT id FROM notebooks WHERE user_id = 1 AND name = 'Getting Started' LIMIT 1),
    'Welcome to Noteworthy!',
    '<h1><strong>Welcome to Noteworthy</strong></h1><p><br></p><p>This is your <strong>rich text editor</strong>. You can format text in many ways:</p><ul><li><strong>Bold text</strong> for emphasis</li><li><em>Italic text</em> for style</li><li><u>Underlined text</u> for importance</li><li><s>Strikethrough</s> for completed items</li></ul><p><br></p><h2>Organize Your Life</h2><p>Use <strong>notebooks</strong> to group related notes together. Use <strong>tags</strong> to cross-reference notes across notebooks.</p><p><br></p><blockquote>The palest ink is better than the best memory. — Chinese Proverb</blockquote><p><br></p><p>Try editing this note to get started!</p>'
WHERE NOT EXISTS (SELECT 1 FROM notes WHERE user_id = 1 AND title = 'Welcome to Noteworthy!');

INSERT INTO notes (user_id, notebook_id, title, body)
SELECT 1,
    (SELECT id FROM notebooks WHERE user_id = 1 AND name = 'Getting Started' LIMIT 1),
    'Keyboard Shortcuts',
    '<h2><strong>Keyboard Shortcuts</strong></h2><p><br></p><p>Master these shortcuts to speed up your workflow:</p><p><br></p><pre class="ql-syntax" spellcheck="false">Ctrl/Cmd + B    → Bold&#10;Ctrl/Cmd + I    → Italic&#10;Ctrl/Cmd + U    → Underline&#10;Ctrl/Cmd + Z    → Undo&#10;Ctrl/Cmd + Y    → Redo</pre><p><br></p><p>The editor supports <span class="ql-font-monospace">monospace code</span>, <span class="ql-size-large">large text</span>, and <span class="ql-size-small">small text</span> too.</p>'
WHERE NOT EXISTS (SELECT 1 FROM notes WHERE user_id = 1 AND title = 'Keyboard Shortcuts');

-- Seed notes for "Inspiration" notebook
INSERT INTO notes (user_id, notebook_id, title, body)
SELECT 1,
    (SELECT id FROM notebooks WHERE user_id = 1 AND name = 'Inspiration' LIMIT 1),
    'Lofi Hip Hop Radio',
    '<h2>Lofi Hip Hop - Beats to Relax/Study To</h2><p><br></p><p>Perfect background music for writing notes and staying focused.</p><p><br></p><iframe class="ql-video" frameborder="0" allowfullscreen="true" src="https://www.youtube.com/embed/jfKfPfyJRdk"></iframe><p><br></p><p><em>This livestream has been going since 2020 — the dedication is real.</em></p>'
WHERE NOT EXISTS (SELECT 1 FROM notes WHERE user_id = 1 AND title = 'Lofi Hip Hop Radio');

INSERT INTO notes (user_id, notebook_id, title, body)
SELECT 1,
    (SELECT id FROM notebooks WHERE user_id = 1 AND name = 'Inspiration' LIMIT 1),
    'The Art of Productivity',
    '<h1>The Art of Productivity</h1><p><br></p><p>A curated collection of ideas on <strong>getting things done</strong>.</p><p><br></p><h2>The Eisenhower Matrix</h2><ol><li><strong>Urgent + Important</strong> — Do it now</li><li><strong>Important, Not Urgent</strong> — Schedule it</li><li><strong>Urgent, Not Important</strong> — Delegate it</li><li><strong>Neither</strong> — Eliminate it</li></ol><p><br></p><h2>Watch: How to Multiply Your Time</h2><iframe class="ql-video" frameborder="0" allowfullscreen="true" src="https://www.youtube.com/embed/y2X7c9SBER0"></iframe><p><br></p><blockquote>You do not rise to the level of your goals. You fall to the level of your systems. — James Clear</blockquote>'
WHERE NOT EXISTS (SELECT 1 FROM notes WHERE user_id = 1 AND title = 'The Art of Productivity');

INSERT INTO notes (user_id, notebook_id, title, body)
SELECT 1,
    (SELECT id FROM notebooks WHERE user_id = 1 AND name = 'Inspiration' LIMIT 1),
    'Creative Coding Inspo',
    '<h2>Creative Coding Inspiration</h2><p><br></p><p>Amazing things people are building with code:</p><p><br></p><iframe class="ql-video" frameborder="0" allowfullscreen="true" src="https://www.youtube.com/embed/4Se0_w0ISYk"></iframe><p><br></p><h3>Ideas to Try</h3><ul><li>Generative art with <strong>p5.js</strong></li><li>Audio visualizers with <strong>Web Audio API</strong></li><li>3D scenes with <strong>Three.js</strong></li><li>Shader experiments on <strong>Shadertoy</strong></li></ul><p><br></p><p><span class="ql-font-monospace">const creativity = passion + code;</span></p>'
WHERE NOT EXISTS (SELECT 1 FROM notes WHERE user_id = 1 AND title = 'Creative Coding Inspo');

-- Seed notes for "Work Projects" notebook
INSERT INTO notes (user_id, notebook_id, title, body)
SELECT 1,
    (SELECT id FROM notebooks WHERE user_id = 1 AND name = 'Work Projects' LIMIT 1),
    'Q1 Planning Notes',
    '<h1>Q1 2026 Planning</h1><p><br></p><h2>Goals</h2><ol><li><strong>Launch v2.0</strong> of the product by end of February</li><li>Increase test coverage to <strong>80%</strong></li><li>Reduce average response time to <strong>&lt;200ms</strong></li></ol><p><br></p><h2>Team Assignments</h2><pre class="ql-syntax" spellcheck="false">Frontend  → Alex, Sarah&#10;Backend   → Mike, Priya&#10;DevOps    → Jordan&#10;Design    → Emma</pre><p><br></p><h2>Key Milestones</h2><ul><li><s>Week 1-2: Architecture review</s></li><li><s>Week 3-4: Core feature development</s></li><li>Week 5-6: Integration testing</li><li>Week 7-8: Beta release + feedback</li></ul><p><br></p><p><em>Next sync: Monday 10am</em></p>'
WHERE NOT EXISTS (SELECT 1 FROM notes WHERE user_id = 1 AND title = 'Q1 Planning Notes');

INSERT INTO notes (user_id, notebook_id, title, body)
SELECT 1,
    (SELECT id FROM notebooks WHERE user_id = 1 AND name = 'Work Projects' LIMIT 1),
    'Meeting Notes - Design Review',
    '<h2>Design Review Meeting</h2><p><em>March 3, 2026</em></p><p><br></p><h3>Attendees</h3><p>Alex, Emma, Sarah, Mike</p><p><br></p><h3>Discussion Points</h3><ul><li>New <strong>color system</strong> approved — moving to Material-inspired dark theme</li><li>Typography: switching from Raleway to <strong>Inter</strong> for better readability</li><li>Emma will deliver updated component library by <strong>Friday</strong></li></ul><p><br></p><h3>Action Items</h3><ol><li>Alex: Update CSS variables across all components</li><li>Sarah: Implement responsive breakpoints</li><li>Mike: API response shape review</li></ol><p><br></p><blockquote>Good design is as little design as possible. — Dieter Rams</blockquote>'
WHERE NOT EXISTS (SELECT 1 FROM notes WHERE user_id = 1 AND title = 'Meeting Notes - Design Review');

-- Seed tags
INSERT INTO tags (author_id, name)
SELECT 1, 'tutorial'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE author_id = 1 AND name = 'tutorial');

INSERT INTO tags (author_id, name)
SELECT 1, 'productivity'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE author_id = 1 AND name = 'productivity');

INSERT INTO tags (author_id, name)
SELECT 1, 'work'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE author_id = 1 AND name = 'work');

-- Tag associations (link notes to tags)
INSERT INTO note_tags (note_id, tag_id)
SELECT n.id, t.id FROM notes n, tags t
WHERE n.title = 'Welcome to Noteworthy!' AND n.user_id = 1
AND t.name = 'tutorial' AND t.author_id = 1
AND NOT EXISTS (SELECT 1 FROM note_tags WHERE note_id = n.id AND tag_id = t.id);

INSERT INTO note_tags (note_id, tag_id)
SELECT n.id, t.id FROM notes n, tags t
WHERE n.title = 'The Art of Productivity' AND n.user_id = 1
AND t.name = 'productivity' AND t.author_id = 1
AND NOT EXISTS (SELECT 1 FROM note_tags WHERE note_id = n.id AND tag_id = t.id);

INSERT INTO note_tags (note_id, tag_id)
SELECT n.id, t.id FROM notes n, tags t
WHERE n.title = 'Q1 Planning Notes' AND n.user_id = 1
AND t.name = 'work' AND t.author_id = 1
AND NOT EXISTS (SELECT 1 FROM note_tags WHERE note_id = n.id AND tag_id = t.id);

INSERT INTO note_tags (note_id, tag_id)
SELECT n.id, t.id FROM notes n, tags t
WHERE n.title = 'Meeting Notes - Design Review' AND n.user_id = 1
AND t.name = 'work' AND t.author_id = 1
AND NOT EXISTS (SELECT 1 FROM note_tags WHERE note_id = n.id AND tag_id = t.id);

-- More demo content, so the demo account looks lived in. Same rule as above:
-- each row is added only when it is missing, so this is safe on every deploy.
-- Notes are backdated so the list shows a spread of "Updated" times.
INSERT INTO notebooks (user_id, name)
SELECT 1, v.name
FROM (VALUES ('Reading List'), ('Travel'), ('Personal')) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM notebooks WHERE user_id = 1 AND name = v.name);

INSERT INTO notes (user_id, notebook_id, title, body, created_at, updated_at)
SELECT 1,
    (SELECT id FROM notebooks WHERE user_id = 1 AND name = v.notebook ORDER BY id LIMIT 1),
    v.title, v.body, now() - v.created_ago, now() - v.updated_ago
FROM (VALUES
    ('Getting Started', 'Tags and Notebooks',
     '<h2>Tags and Notebooks</h2><p><br></p><p>Every note lives in exactly <strong>one notebook</strong>. Think of notebooks as folders: Work, Travel, Personal.</p><p><br></p><p><strong>Tags</strong> cut across notebooks. A note in Work and a note in Personal can both be tagged <em>todo</em>, and opening that tag on the Tags page shows them together.</p><p><br></p><h3>Tips</h3><ul><li>Add a tag at the bottom of the editor, under the note.</li><li>Keep tags short and lowercase so they are easy to scan.</li><li>Notes save while you type, so there is no save button to forget.</li></ul>',
     interval '45 days', interval '6 days'),
    ('Work Projects', 'Sprint Retro',
     '<h2>Sprint Retro</h2><p><br></p><h3>Went well</h3><ul><li>Shipped the new onboarding flow two days early</li><li>Pairing on the flaky tests cut CI failures in half</li></ul><p><br></p><h3>Did not go well</h3><ul><li>Too many tickets pulled in mid-sprint</li><li>Design handoff for settings was late</li></ul><p><br></p><h3>Try next sprint</h3><ol><li>No new tickets after Wednesday without a swap</li><li>Design review on Monday, not Thursday</li><li>Keep pairing on anything that touches CI</li></ol>',
     interval '2 days', interval '2 days'),
    ('Work Projects', 'API Rate Limiting Ideas',
     '<h2>API Rate Limiting</h2><p><br></p><p>Goal: stop one noisy client from slowing everyone else down.</p><p><br></p><h3>Token bucket</h3><ul><li>Each client gets a bucket of N tokens that refills at a steady rate.</li><li>Every request takes one token. Empty bucket means the request is refused.</li><li>Allows short bursts but caps the average rate.</li></ul><p><br></p><h3>Implementation notes</h3><pre class="ql-syntax" spellcheck="false">key   = rate:{client_id}:{minute}&#10;INCR key, EXPIRE key 60&#10;count &gt; limit  →  429 Too Many Requests</pre><p><br></p><p>Send a <span class="ql-font-monospace">Retry-After</span> header with every 429 so clients know when to try again.</p>',
     interval '14 days', interval '9 days'),
    ('Work Projects', '1:1 Agenda',
     '<h2>1:1 Agenda</h2><p><br></p><ol><li>Status on the search migration, and what is blocking it</li><li>Feedback on last week''s design doc</li><li>Q3 goals: what should I own?</li><li><s>Ask about conference budget</s></li></ol><p><br></p><p><em>Bring: the latency graphs from Tuesday.</em></p>',
     interval '8 days', interval '20 hours'),
    ('Inspiration', 'App Ideas',
     '<h2>App Ideas</h2><p><br></p><ul><li><strong>Plant tracker</strong>: photo of each plant, reminders that learn how fast the soil dries out</li><li><strong>Shared grocery list</strong> sorted by store aisle</li><li><strong>Commute playlist</strong> that fits the exact length of the trip</li><li><strong>Recipe scaler</strong>: paste a recipe, pick servings, get new amounts</li></ul>',
     interval '70 days', interval '18 days'),
    ('Reading List', 'Books to Read',
     '<h2>Books to Read</h2><p><br></p><ul><li><s>Atomic Habits — James Clear</s></li><li><s>The Design of Everyday Things — Don Norman</s></li><li>Deep Work — Cal Newport</li><li>Project Hail Mary — Andy Weir</li><li>Designing Data-Intensive Applications — Martin Kleppmann</li><li>Four Thousand Weeks — Oliver Burkeman</li></ul><p><br></p><p><em>One fiction, one non-fiction at a time.</em></p>',
     interval '60 days', interval '4 days'),
    ('Reading List', 'Notes: The Design of Everyday Things',
     '<h2>The Design of Everyday Things</h2><p><em>Don Norman</em></p><p><br></p><h3>Key ideas</h3><ul><li><strong>Affordances</strong>: what actions an object makes possible.</li><li><strong>Signifiers</strong>: the cues that show where to act, like a flat plate on a door that says push.</li><li><strong>Mapping</strong>: controls laid out like the things they control, such as stove knobs that match the burners.</li><li><strong>Feedback</strong>: every action should get an immediate, clear response.</li><li><strong>Conceptual model</strong>: the story a user builds about how the thing works.</li></ul><p><br></p><p><strong>Big takeaway:</strong> when people struggle with something, blame the design before the person.</p>',
     interval '30 days', interval '12 days'),
    ('Travel', 'Tokyo Trip: Packing List',
     '<h2>Tokyo Packing List</h2><p><br></p><ul><li><s>Passport</s></li><li><s>Suica card added to phone wallet</s></li><li>Some cash in yen; plenty of small places are cash only</li><li>Comfortable walking shoes</li><li>eSIM for data</li><li>Small bag for trash, since public bins are rare</li></ul><p><br></p><p>No plug adapter needed: Japan uses the same plug shape as the US.</p>',
     interval '18 days', interval '3 days'),
    ('Travel', 'Tokyo Trip: Itinerary',
     '<h2>Tokyo Itinerary</h2><p><br></p><ol><li><strong>Day 1</strong>: Shibuya Crossing, Shibuya Sky at sunset</li><li><strong>Day 2</strong>: Senso-ji in Asakusa early, then Ueno Park</li><li><strong>Day 3</strong>: teamLab Planets, lunch at Tsukiji Outer Market</li><li><strong>Day 4</strong>: Day trip to Kamakura for the Great Buddha</li><li><strong>Day 5</strong>: Shinjuku Gyoen in the morning, dinner in Omoide Yokocho</li></ol><p><br></p><p><em>Book teamLab tickets ahead; they sell out.</em></p>',
     interval '21 days', interval '7 days'),
    ('Travel', 'Weekend in the Hudson Valley',
     '<h2>Hudson Valley Weekend</h2><p><br></p><ul><li>Metro-North Hudson Line from Grand Central to Beacon</li><li>Dia Beacon in the morning</li><li>Lunch on Main Street in Beacon</li><li>Hike in Hudson Highlands State Park; check trail closures first</li><li>Sunset by the river in Cold Spring</li></ul>',
     interval '40 days', interval '25 days'),
    ('Personal', 'Grocery List',
     '<h2>Groceries</h2><p><br></p><ul><li><s>Eggs</s></li><li><s>Oat milk</s></li><li>Spinach</li><li>Lemons</li><li>Rice</li><li>Coffee beans</li><li>Dish soap</li></ul>',
     interval '2 days', interval '3 hours'),
    ('Personal', 'Sunday Pancakes',
     '<h2>Sunday Pancakes</h2><p><em>Makes about 8</em></p><p><br></p><h3>Ingredients</h3><ul><li>1½ cups flour</li><li>3½ tsp baking powder</li><li>1 tbsp sugar</li><li>¼ tsp salt</li><li>1¼ cups milk</li><li>1 egg</li><li>3 tbsp melted butter</li></ul><p><br></p><h3>Steps</h3><ol><li>Whisk the dry ingredients together.</li><li>Add the milk, egg and butter and mix until just combined. A few lumps are fine.</li><li>Pour about ¼ cup per pancake onto a hot, greased pan.</li><li>Flip when bubbles form on top, then cook until golden.</li></ol>',
     interval '50 days', interval '15 days'),
    ('Personal', 'Gift Ideas',
     '<h2>Gift Ideas</h2><p><br></p><ul><li><strong>Mom</strong>: pottery class for two</li><li><strong>Dad</strong>: a good chef''s knife</li><li><strong>Sam</strong>: concert tickets</li><li><s><strong>Jess</strong>: plant and a nice pot</s></li></ul>',
     interval '90 days', interval '33 days')
) AS v(notebook, title, body, created_ago, updated_ago)
WHERE NOT EXISTS (SELECT 1 FROM notes WHERE user_id = 1 AND title = v.title);

INSERT INTO tags (author_id, name)
SELECT 1, v.name
FROM (VALUES ('reading'), ('travel'), ('todo'), ('ideas'), ('recipes')) AS v(name)
ON CONFLICT (author_id, name) DO NOTHING;

INSERT INTO note_tags (note_id, tag_id)
SELECT n.id, t.id
FROM (VALUES
    ('Tags and Notebooks', 'tutorial'),
    ('Keyboard Shortcuts', 'tutorial'),
    ('Creative Coding Inspo', 'ideas'),
    ('Sprint Retro', 'work'),
    ('API Rate Limiting Ideas', 'work'),
    ('API Rate Limiting Ideas', 'ideas'),
    ('1:1 Agenda', 'work'),
    ('1:1 Agenda', 'todo'),
    ('App Ideas', 'ideas'),
    ('Books to Read', 'reading'),
    ('Books to Read', 'todo'),
    ('Notes: The Design of Everyday Things', 'reading'),
    ('Tokyo Trip: Packing List', 'travel'),
    ('Tokyo Trip: Packing List', 'todo'),
    ('Tokyo Trip: Itinerary', 'travel'),
    ('Weekend in the Hudson Valley', 'travel'),
    ('Grocery List', 'todo'),
    ('Sunday Pancakes', 'recipes'),
    ('Gift Ideas', 'ideas')
) AS v(title, tag)
JOIN notes n ON n.user_id = 1 AND n.title = v.title
JOIN tags t ON t.author_id = 1 AND t.name = v.tag
ON CONFLICT (note_id, tag_id) DO NOTHING;
