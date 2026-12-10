import { apiFetch } from './apiHelper';

export const signup = (user) =>
    apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: user.email, username: user.username || user.email, password: user.password }),
    });

export const login = (user) =>
    apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: user.email, password: user.password }),
    });

// The DEMO button: the server makes a throwaway guest with its own copy of
// the demo notes and logs the browser in as it.
export const startDemo = () =>
    apiFetch('/api/auth/guest', { method: 'POST' });

export const logout = () =>
    apiFetch('/api/auth/logout', { method: 'POST' });

export const checkSession = () =>
    apiFetch('/api/auth/session');

export const lookForUser = (email) =>
    apiFetch(`/api/auth/lookForUser?email=${encodeURIComponent(email)}`);
