import React, { useRef, useState } from 'react';

// Cover images on the Notebooks and Tags cards (card_grid.scss).

// Big enough for a card on a retina screen, small enough that a phone photo
// of several MB is sent as about 40-120 KB.
const MAX_SIDE = 800;

// Reads a picked image and redraws it as a JPEG data URL no larger than
// MAX_SIDE. A file the browser can't decode (HEIC on most desktops, a PDF
// renamed .jpg) rejects with a message the card shows.
export function shrinkImage(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
            const context = canvas.getContext('2d');
            // JPEG has no transparency: a see-through PNG gets the card's slate.
            context.fillStyle = '#263238';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Couldn't read that image. Try a JPEG or PNG."));
        };
        img.src = url;
    });
}

// The cover's URL, or null when there is none. The date in it changes with
// every new cover, so the browser never shows the old one from its cache.
export const coverUrl = (kind, item) =>
    item.cover_at ? `/api/${kind}/${item.id}/cover?v=${encodeURIComponent(item.cover_at)}` : null;

// The picture twice: a two-color print of it at rest, and the photo itself,
// which fades in when the card is hovered or its link has keyboard focus.
export const CardCover = ({ src }) => (
    <div className="cardGrid__cover" aria-hidden="true">
        <img className="cardGrid__coverPrint" src={src} alt="" decoding="async" />
        <span className="cardGrid__coverInk" />
        <img className="cardGrid__coverPhoto" src={src} alt="" decoding="async" />
    </div>
);

// "Add cover" (or "Change cover") opens the file picker; "Remove cover" shows
// once there is one. onChange(dataUrl or null) returns a promise.
export const CoverButtons = ({ name, hasCover, onChange }) => {
    const input = useRef(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const run = (promise) => {
        setBusy(true);
        setError(null);
        promise
            .catch((e) => setError((e.responseJSON && e.responseJSON[0]) || e.message))
            .then(() => setBusy(false));
    };

    const pick = (event) => {
        const file = event.target.files[0];
        // Cleared so that picking the same file again still counts as a change
        event.target.value = '';
        if (file) run(shrinkImage(file).then(onChange));
    };

    const addLabel = `${hasCover ? 'Change' : 'Add'} cover image for ${name}`;

    return (
        <span className="cardGrid__coverActions">
            {error && <span className="cardGrid__coverError" role="alert">{error}</span>}
            <input ref={input} type="file" accept="image/*" hidden tabIndex={-1} onChange={pick} />
            <button
                type="button"
                className="cardGrid__icon cardGrid__icon--cover"
                aria-label={addLabel}
                title={hasCover ? 'Change cover image' : 'Add cover image'}
                disabled={busy}
                onClick={() => input.current.click()}>
                <i className="fas fa-image" aria-hidden="true" />
            </button>
            {hasCover && (
                <button
                    type="button"
                    className="cardGrid__icon cardGrid__icon--cover"
                    aria-label={`Remove cover image from ${name}`}
                    title="Remove cover image"
                    disabled={busy}
                    onClick={() => run(onChange(null))}>
                    <i className="fas fa-eraser" aria-hidden="true" />
                </button>
            )}
        </span>
    );
};
