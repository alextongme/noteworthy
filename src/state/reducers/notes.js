import {
    RECEIVE_NOTES,
    RECEIVE_NOTE,
    REMOVE_NOTE
} from "../actions/note";

import {
    REMOVE_NOTEBOOK
} from "../actions/notebook";

import {
    RECEIVE_TAG,
    REMOVE_TAG
} from "../actions/tag";

// Gives every note in the store the right copy of one tag: added where
// tag.note_ids lists the note, dropped everywhere else. Notes that do not
// change keep the same object, so React only redraws the ones that did.
function syncTag(notes, tag, noteIdsWithTag) {
    const nextNotes = Object.assign({}, notes);
    Object.values(notes).forEach((note) => {
        const others = note.tags.filter((t) => t.id !== tag.id);
        const hasTag = noteIdsWithTag.includes(note.id);
        if (!hasTag && others.length === note.tags.length) return;
        nextNotes[note.id] = Object.assign({}, note, {
            tags: hasTag ? others.concat(tag) : others
        });
    });
    return nextNotes;
}

export default (prevState = {}, action) => {
    Object.freeze(prevState);
    // debugger
    let nextState = Object.assign({}, prevState);
    switch(action.type) {
        
        // when fetching all notes, fill the database with each note and normalize the state
        case RECEIVE_NOTES:
            const newNotes = {};
            Object.values(action.notes).forEach((note) => {
                newNotes[note.id] = note;
            })
            return Object.assign({}, prevState, newNotes);

        // when updating a note or creating a new one, replace or create a new note in the state respectively
        case RECEIVE_NOTE:
            const newNote = { [action.note.id]: action.note };
            return Object.assign({}, prevState, newNote);

        // when deleting a note, remove it from the state
        case REMOVE_NOTE:
            // debugger
            delete nextState[action.note.id]
            return nextState;
        
        // when a notebook is removed, delete all associated notes from the store
        case REMOVE_NOTEBOOK:
            action.notebook.note_ids.forEach((noteId) => {
                delete nextState[noteId]
            })
            return nextState;
        
        // a tag was added to or taken off a note: the server sends the tag
        // with the ids of every note that still has it
        case RECEIVE_TAG:
            return syncTag(prevState, action.tag, action.tag.note_ids);

        // a tag was deleted outright: no note has it any more
        case REMOVE_TAG:
            return syncTag(prevState, action.tag, []);

        default:
            return prevState;
    }
};