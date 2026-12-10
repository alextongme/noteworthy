import {
    RECEIVE_TAGS,
    RECEIVE_TAG,
    REMOVE_TAG
} from "../actions/tag";

import {
    REMOVE_NOTE
} from "../actions/note";

import {
    REMOVE_NOTEBOOK
} from "../actions/notebook";

// Takes the given note ids off every tag. Tags that do not change keep the
// same object.
function dropNotes(tags, noteIds) {
    const next = Object.assign({}, tags);
    Object.values(tags).forEach((tag) => {
        const kept = tag.note_ids.filter((id) => !noteIds.includes(id));
        if (kept.length === tag.note_ids.length) return;
        next[tag.id] = Object.assign({}, tag, { note_ids: kept });
    });
    return next;
}

export default (prevState = {}, action) => {
    Object.freeze(prevState);
    let nextState = Object.assign({}, prevState);
    switch(action.type) {
        case RECEIVE_TAGS:
            const newTags = {};
            Object.values(action.tags).forEach((tag) => {
                newTags[tag.id] = tag;
            })
            return Object.assign({}, prevState, newTags);
        case RECEIVE_TAG:
            const newTag = { [action.tag.id]: action.tag };
            return Object.assign({}, prevState, newTag);
        case REMOVE_TAG:
            delete nextState[action.tag.id]
            return nextState;

        // when a note is removed, take its id off each of its tags
        case REMOVE_NOTE:
            return dropNotes(prevState, [action.note.id]);

        // a deleted notebook takes its notes with it
        case REMOVE_NOTEBOOK:
            return dropNotes(prevState, action.notebook.note_ids);

        default:
            return prevState;
    }
};