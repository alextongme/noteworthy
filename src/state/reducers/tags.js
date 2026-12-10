import {
    RECEIVE_TAGS,
    RECEIVE_TAG,
    REMOVE_TAG
} from "../actions/tag";

import {
    REMOVE_NOTE
} from "../actions/note";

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
            action.note.tag_ids.forEach((tag_id) => {
                const tag = nextState[tag_id];
                if (!tag) return;
                nextState[tag_id] = Object.assign({}, tag, {
                    note_ids: tag.note_ids.filter((id) => id !== action.note.id)
                });
            })
            return nextState;

        default:
            return prevState;
    }
};