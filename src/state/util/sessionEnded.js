import { logoutCurrentUser, receiveErrors } from '../actions/session';

export const SESSION_ENDED = "Your session ended. Log in again, or press DEMO to start a new demo.";

// The handler apiFetch calls on a 401. It acts only while someone is logged
// in: a failed login also answers 401 and must not be turned into this.
export const sessionEndedHandler = (store, location = window.location) => () => {
    if (!store.getState().session.id) return;
    store.dispatch(logoutCurrentUser());
    store.dispatch(receiveErrors([SESSION_ENDED]));
    location.hash = '#/login';
};
