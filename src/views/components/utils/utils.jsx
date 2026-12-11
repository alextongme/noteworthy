import TimeAgo from 'javascript-time-ago';
import en from 'javascript-time-ago/locale/en'
TimeAgo.addLocale(en);
const timeAgo = new TimeAgo('en-US');

export const time = (timestamp) => {
    let timeObj = new Date(timestamp);
    return (timeAgo.format(timeObj));
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

// A note's body as a short line of plain text, for the note list. Rendering
// the stored HTML there would run a Quill per note and load every embedded
// video; text React escapes runs nothing.
export const snippet = (html, maxLength = 200) => {
    const text = String(html || '')
        .replace(/<(br|\/p|\/li|\/h\d|\/div|\/blockquote|\/pre)\b[^>]*>/gi, ' ')
        .replace(/<[^>]*>/g, '')
        .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, code) => {
            if (code[0] !== '#') return ENTITIES[code.toLowerCase()] || match;
            const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
            return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
        })
        .replace(/\s+/g, ' ')
        .trim();
    return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text;
};

// Whether a note's title or text contains the search, ignoring case. A blank
// search matches every note.
export const noteMatches = (note, query) => {
    const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const text = `${note.title || ''} ${snippet(note.body, Infinity)}`.toLowerCase();
    return words.every((word) => text.includes(word));
};

// A DEMO guest: server/demo/guest.js names each one guest_ plus 16 hex
// digits. Signups through the app get their email as username, so never
// match. Guests play Mike Demo (template.json) and get his avatar: the
// drawing from alextong.me (public/brand/alex-cartoon.png) on a square.
export const isGuest = (user) => !!user && /^guest_[0-9a-f]{16}$/.test(user.username || '');
export const GUEST_PHOTO = '/images/mike-demo.png';

// First and last name, or the username when neither was filled in.
export const displayName = (user) => {
    const name = [user.first_name, user.last_name].filter(Boolean).join(' ');
    return name || user.username;
};
