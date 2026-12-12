import { NOTES_LOAD } from '../actions/note';

// "loading" until the first notes and notebooks arrive, then "loaded", or
// "failed" if either request failed.
export default (state = "loading", action) => {
    switch(action.type) {
        case NOTES_LOAD:
            return action.status;
        default:
            return state;
    }
};
