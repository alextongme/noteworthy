// Saves one note for the editor. Only one save is in flight at a time, so an
// older save can never land after a newer one; text typed meanwhile goes when
// it finishes. Nothing counts as saved until the server says so.

// A keepalive request can outlive a closed tab, but the browser refuses one
// once the keepalive bodies in flight pass 64 KB in total. Leave some room.
export const KEEPALIVE_MAX_BYTES = 60 * 1024;

// Render's free plan answers 502 for about 30 seconds while it wakes up.
export const RETRY_DELAYS_MS = [5000, 10000, 20000];

const byteLength = (text) => new TextEncoder().encode(text).length;

export default class NoteSaver {
    // read: () => ({ title, body }), what the editor shows now.
    // send: (note, { keepalive }) => a promise, the PATCH.
    // onStatus: called with "saving", "saved", "retrying", "error" or "too-large".
    constructor({ id, title, body, read, send, onStatus }) {
        this.id = id;
        this.saved = { title, body };
        this.read = read;
        this.send = send;
        this.onStatus = onStatus || (() => {});
        this.inFlight = new Set();
        this.queued = false;
        this.retries = 0;
        this.retryTimer = null;
        this.stopped = false;
    }

    // Quill rewrote the loaded note into its own HTML: the server has that.
    assumeSaved(fields) {
        this.saved = { ...this.saved, ...fields };
    }

    isDirty() {
        const { title, body } = this.read();
        return title !== this.saved.title || body !== this.saved.body;
    }

    // urgent: the page may be closing, so don't wait for the save in flight.
    save({ urgent = false, retry = false } = {}) {
        clearTimeout(this.retryTimer);
        this.retryTimer = null;
        if (this.stopped || !this.isDirty()) return;
        if (this.inFlight.size && !urgent) {
            this.queued = true;
            return;
        }
        if (!retry) this.retries = 0;
        this.queued = false;

        const { title, body } = this.read();
        const note = { id: this.id, title, body };
        const previous = this.saved;
        const sent = { title, body };
        this.saved = sent;

        const bytes = byteLength(JSON.stringify({ note }));
        let keepaliveBytes = 0;
        this.inFlight.forEach((r) => { if (r.keepalive) keepaliveBytes += r.bytes; });
        const request = { bytes, keepalive: keepaliveBytes + bytes <= KEEPALIVE_MAX_BYTES };
        this.inFlight.add(request);
        this.onStatus("saving");

        // Sent now, not a tick later: a closing page may not get that tick.
        let sending;
        try {
            sending = Promise.resolve(this.send(note, { keepalive: request.keepalive }));
        } catch (error) {
            sending = Promise.reject(error);
        }
        return sending
            .then(
                () => { this.retries = 0; },
                (error) => {
                    // The server still has the older text. Put it back, so
                    // the next save sends this text again.
                    if (this.saved === sent) this.saved = previous;
                    request.error = error || new Error("Save failed");
                }
            )
            .then(() => {
                this.inFlight.delete(request);
                if (this.inFlight.size) return;
                const queued = this.queued;
                this.queued = false;
                if (queued && !this.stopped && this.isDirty()) return this.save();
                if (request.error) return this.failed(request.error);
                this.onStatus("saved");
            });
    }

    failed(error) {
        const status = error.status;
        // The same text would only be refused again.
        if (status === 413) return this.onStatus("too-large");
        const passing = !status || status === 429 || status >= 500;
        if (passing && this.retries < RETRY_DELAYS_MS.length && !this.stopped) {
            const delay = RETRY_DELAYS_MS[this.retries];
            this.retries += 1;
            this.retryTimer = setTimeout(() => this.save({ retry: true }), delay);
            return this.onStatus("retrying");
        }
        this.onStatus("error");
    }

    // The page is being hidden or closed: send what is unsaved now. Returns
    // true when nothing is at risk, false when a save that the closing page
    // would cancel (too big for keepalive) is still on its way.
    flush() {
        if (this.stopped) return true;
        this.save({ urgent: true });
        if (this.isDirty()) return false;
        return [...this.inFlight].every((r) => r.keepalive);
    }

    // The note is being deleted: never save it again.
    stop() {
        this.stopped = true;
        clearTimeout(this.retryTimer);
        this.retryTimer = null;
    }

    // The delete failed and the note is still there: save it again.
    resume() {
        this.stopped = false;
    }
}
