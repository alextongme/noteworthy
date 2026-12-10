import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useRouteMatch } from 'react-router-dom';
import { fetchNotes, moveNote } from '../../../../../state/actions/note';
import { fetchNotebooks } from '../../../../../state/actions/notebook';
import { closeModal } from '../../../../../state/actions/modal';

// Every route that shows an open note, so Move works from each list.
export const OPEN_NOTE_PATHS = [
    "/main/notes/:noteId",
    "/main/notebooks/:notebookId/notes/:noteId",
    "/main/tags/:tagId/notes/:noteId",
];

const NoteMove = () => {
    const dispatch = useDispatch();
    const match = useRouteMatch(OPEN_NOTE_PATHS);

    const notebooks = useSelector(state => state.entities.notebooks);
    const notes = useSelector(state => state.entities.notes);
    const [moving, setMoving] = useState(false);
    const [error, setError] = useState(null);

    const currNote = match && notes[match.params.noteId];
    if (!currNote) return null;
    const currNotebook = notebooks[currNote.notebook_id] || currNote.notebook;

    const changeNotebook = async (notebook) => {
        if (moving) return;
        setMoving(true);
        setError(null);
        try {
            await dispatch(moveNote(currNote.id, notebook.id));
        } catch (e) {
            setError((e.responseJSON && e.responseJSON[0]) || "Couldn't move the note. Please try again.");
            setMoving(false);
            return;
        }
        // The move is saved; a failed refresh only leaves the lists as the
        // move already updated them.
        await Promise.all([
            dispatch(fetchNotes()),
            dispatch(fetchNotebooks()),
        ]).catch(() => {});
        dispatch(closeModal());
    };


    return (
        <div className="noteMoveModal">
            <div className="noteMoveModal__topContainer">
                <h2 className="universal__h2 notebookForm__h2--header">
                    Move note "{currNote.title}"
                </h2>
                <i className="fas fa-times-circle" onClick={() => dispatch(closeModal())} />
            </div>

            <h3 className="universal__h3">
                This note is currently in: "{currNotebook.name}". Where would you like to move it to?
            </h3>

            {error && <p className="sessionForm__errors" role="alert">{error}</p>}

            <section className="noteMoveModal__table">
                {Object.values(notebooks).map((notebook, idx) => {
                    if(notebook.id !== currNotebook.id) {
                        return (<div className="noteMoveModal__rows universal__h3" key={idx} value={notebook.id} onClick={() => changeNotebook(notebook)}>{notebook.name}</div>);
                    }
                })}
            </section>

        </div>
    );
}

export default NoteMove;
