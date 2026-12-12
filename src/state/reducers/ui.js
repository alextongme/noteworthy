import { combineReducers } from 'redux';

import modal from './modal';
import dropdown from './dropdown';
import notesLoad from './notesLoad';

export default combineReducers({
    modal,
    dropdown,
    notesLoad
})
