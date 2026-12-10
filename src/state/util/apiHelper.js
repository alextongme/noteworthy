// Shared fetch wrapper that mimics jQuery $.ajax behavior:
// - Resolves with parsed JSON on success
// - Rejects with an Error carrying `status` and `responseJSON`, where
//   responseJSON is always an array of strings the forms can show as is.

const NETWORK_ERROR = "Couldn't reach the server. Check your connection and try again.";

function fallbackMessage(status) {
    if (status === 413) return "That's too large to save.";
    if (status === 429) return "Too many tries. Wait a minute and try again.";
    if (status >= 502 && status <= 504) {
        return "The server is waking up. Try again in a few seconds.";
    }
    return "Something went wrong. Please try again.";
}

// The server answers errors as an array of strings (validation) or as
// { error }. Anything else (an HTML error page, passport's plain-text
// "Unauthorized", null) gets a message chosen by status.
export function errorMessages(status, data) {
    if (Array.isArray(data)) {
        const strings = data.filter((item) => typeof item === "string" && item);
        if (strings.length) return strings;
    }
    if (data && typeof data.error === "string" && data.error) return [data.error];
    return [fallbackMessage(status)];
}

// Called on every 401, so an expired login (a guest after 24 hours) sends the
// browser back to the login page instead of leaving a broken app. index.jsx
// sets it once the store exists.
let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
    onUnauthorized = handler;
}

export async function apiFetch(url, options = {}) {
    let res;
    try {
        res = await fetch(url, {
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            ...options,
        });
    } catch (e) {
        const error = new Error(NETWORK_ERROR);
        error.status = 0;
        error.responseJSON = [NETWORK_ERROR];
        throw error;
    }

    const data = await res.json().catch(() => null);

    if (!res.ok) {
        const error = new Error(res.statusText);
        error.status = res.status;
        error.responseJSON = errorMessages(res.status, data);
        if (res.status === 401 && onUnauthorized) onUnauthorized();
        throw error;
    }

    return data;
}
