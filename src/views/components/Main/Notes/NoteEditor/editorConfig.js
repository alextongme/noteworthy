// The editor's settings that need no browser, kept apart from NoteEditor so
// tests can load them without Quill (which touches `document` on import).

// Quill drops any format missing from this list, from loaded notes too, and
// the next save would store the note without it. A format the toolbar offers
// or a saved note uses must be here.
export const FORMATS = [
    'header',
    'font',
    'size',
    'bold', 'italic', 'underline', 'strike', 'blockquote', 'code-block',
    'list', 'indent',
    'color', 'background',
    'link', 'image', 'video'
];

// What each toolbar control does, shown on hover. Keyed by the format Quill
// names the control after (its ql-* class), then by the button's value where
// one format has several buttons.
export const TOOLBAR_TITLES = {
    header: 'Heading',
    font: 'Font',
    size: 'Text size',
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strike: 'Strikethrough',
    blockquote: 'Quote',
    'code-block': 'Code block',
    list: { ordered: 'Numbered list', bullet: 'Bullet list', check: 'Checklist' },
    indent: { '-1': 'Decrease indent', '+1': 'Increase indent' },
    color: 'Text color',
    background: 'Highlight color',
    link: 'Insert link',
    image: 'Insert image',
    video: 'Embed video',
    clean: 'Clear formatting',
};

export const toolbarTitle = (format, value) => {
    const title = TOOLBAR_TITLES[format];
    return typeof title === 'object' ? title[value] : title;
};

// The note's words, counted from Quill's plain text.
export const countWords = (text) => (String(text || '').match(/\S+/g) || []).length;

// The "/" menu. Each command is the same quill.format(format, value) call the
// toolbar makes, so the note stores the same HTML either way.
export const SLASH_COMMANDS = [
    { label: 'Heading 1', hint: 'H1', format: 'header', value: 1 },
    { label: 'Heading 2', hint: 'H2', format: 'header', value: 2 },
    { label: 'Bullet list', hint: '•', format: 'list', value: 'bullet' },
    { label: 'Numbered list', hint: '1.', format: 'list', value: 'ordered' },
    { label: 'Quote', hint: '“', format: 'blockquote', value: true },
    { label: 'Code block', hint: '{}', format: 'code-block', value: true },
];

// The commands with a word that starts with what was typed after the "/":
// "hea" leaves both headings, "list" both lists.
export const filterCommands = (query) => SLASH_COMMANDS.filter((command) =>
    command.label.toLowerCase().split(' ').some((word) => word.startsWith(query.toLowerCase())));

// Given the line's text up to the cursor, what was typed after a "/" that
// starts the line or follows a space: "" right after the "/", "hea" after
// "/hea". null when there is no such "/" (no menu), so "a/b" and links are
// left alone, and a space ends the command.
export const slashQuery = (textBeforeCursor) => {
    const match = textBeforeCursor.match(/(?:^|\s)\/(\S*)$/);
    return match ? match[1] : null;
};
