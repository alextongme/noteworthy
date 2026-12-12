import * as APIUtil from '../util/noteApi';
import { fetchNotebooks } from './notebook';

export const RECEIVE_NOTE = "RECEIVE_NOTE";
export const RECEIVE_NOTES = "RECEIVE_NOTES";
export const REMOVE_NOTE = "REMOVE_NOTE";
export const NOTES_LOAD = "NOTES_LOAD";

export const receiveNote = (note) => {
    return {
        type: RECEIVE_NOTE,
        note
    }
};

export const receiveNotes = (notes) => {
    return {
        type: RECEIVE_NOTES,
        notes
    }
};

export const removeNote = (note) => {
    return {
        type: REMOVE_NOTE,
        note
    }
};

// action thunk creators for getting notes of current user
export const fetchNotes = () => (dispatch) => {
    // take in callback functions for (success, failure)
    // dispatch current user on success
    // dispatch errors on reject
    return APIUtil.fetchNotes().then((notes) => {
        return dispatch(receiveNotes(notes));
    });
};

export const fetchNote = (noteId) => (dispatch) => {
    return APIUtil.fetchNote(noteId).then((note) => {
        return dispatch(receiveNote(note));
    });
};

export const createNote = (note) => (dispatch) => {
    // debugger
    return APIUtil.createNote(note).then((note) => {
        // debugger
        return dispatch(receiveNote(note));
    });
};

export const updateNote = (note, options) => (dispatch) => {
    return APIUtil.updateNote(note, options).then((note) => {
        // debugger
        return dispatch(receiveNote(note));
    });
};

export const deleteNote = (noteId) => (dispatch) => {
    return APIUtil.deleteNote(noteId).then((note) => {
        // debugger
        return dispatch(removeNote(note));
    });
};

// Sends only the new notebook, so a move never overwrites the title or body
// with what the store had (the editor may hold newer, unsaved text).
export const moveNote = (noteId, notebookId) => (dispatch) => {
    return APIUtil.updateNote({ id: noteId, notebook: { id: notebookId } }).then((note) => {
        return dispatch(receiveNote(note));
    });
};

export const notesLoad = (status) => {
    return {
        type: NOTES_LOAD,
        status
    }
};

// The notes list needs both the notes and the notebooks. Until both arrive it
// says it is loading, and if either request fails it says so and offers to
// try again, instead of "There are no notes to display".
export const loadNotes = () => (dispatch) => {
    dispatch(notesLoad("loading"));
    return Promise.all([dispatch(fetchNotes()), dispatch(fetchNotebooks())]).then(
        () => dispatch(notesLoad("loaded")),
        () => dispatch(notesLoad("failed"))
    );
};
