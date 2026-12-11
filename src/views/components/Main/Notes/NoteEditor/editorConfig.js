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

// The note's words, counted from Quill's plain text.
export const countWords = (text) => (String(text || '').match(/\S+/g) || []).length;
