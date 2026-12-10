import {
    RECEIVE_NOTEBOOKS,
    RECEIVE_NOTEBOOK,
    REMOVE_NOTEBOOK
} from "../actions/notebook";

import {
    RECEIVE_NOTE,
    REMOVE_NOTE
} from "../actions/note";

// Returns the notebooks with each one's note_ids matching where the note now
// lives: added to its notebook, dropped from any other. Notebooks that do not
// change keep the same object, and when none does (an ordinary save) the
// state itself stays the same, so nothing redraws.
function placeNote(notebooks, noteId, notebookId) {
    let next = notebooks;
    Object.values(notebooks).forEach((notebook) => {
        const has = notebook.note_ids.includes(noteId);
        const belongs = notebook.id === notebookId;
        if (has === belongs) return;
        if (next === notebooks) next = Object.assign({}, notebooks);
        next[notebook.id] = Object.assign({}, notebook, {
            note_ids: belongs
                ? notebook.note_ids.concat(noteId)
                : notebook.note_ids.filter((id) => id !== noteId)
        });
    });
    return next;
}

export default (prevState = {}, action) => {
    Object.freeze(prevState);
    let nextState = Object.assign({}, prevState);
    switch(action.type) {
        case RECEIVE_NOTEBOOKS:
            const newNotebooks = {};
            Object.values(action.notebooks).forEach((notebook) => {
                newNotebooks[notebook.id] = notebook;
            })
            return Object.assign({}, prevState, newNotebooks);
        case RECEIVE_NOTEBOOK:
            const newNotebook = { [action.notebook.id]: action.notebook };
            return Object.assign({}, prevState, newNotebook);
        case REMOVE_NOTEBOOK:
            delete nextState[action.notebook.id]
            return nextState;

        // a note was created, saved or moved: make sure only its notebook lists it
        case RECEIVE_NOTE:
            return placeNote(prevState, action.note.id, action.note.notebook_id);

        // when a note is removed, delete the note-id association in the notebook
        case REMOVE_NOTE:
            return placeNote(prevState, action.note.id, null);

        default:
            return prevState;
    }
};