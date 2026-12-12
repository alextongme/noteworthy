import React, { useState } from "react";
import {NavLink, useRouteMatch } from 'react-router-dom';
import * as ComUtil from '../../../utils/utils';
import { Paw } from '../../../utils/Savanna';

import { loadNotes } from '../../../../../state/actions/note';

import { useSelector, useDispatch } from "react-redux";

const NotesNav = () => {
    const dispatch = useDispatch();
    const notebooks = useSelector(state => state.entities.notebooks);
    const notes = useSelector(state => state.entities.notes);
    const tags = useSelector(state => state.entities.tags);
    const load = useSelector(state => state.ui.notesLoad);

    const match = useRouteMatch();
    const [query, setQuery] = useState("");
    let sortedNotes;
    let selectedNotes = [];
    let shownNotes = [];
    let notebookName = "All notes";

    /// pick which notes you want, all notes or notes from a specific notebook
    if(Object.keys(notebooks).length === 0) {
        sortedNotes = <h2 className="universal__h2 notesNav__h2--noNotes"><Paw className="notesNav__paw" />There are no notes to display. <br></br> Start by making a notebook!</h2>;
    } else {
        // Notes, notebooks and tags load separately, so after a refresh a
        // notebook or tag can list note ids whose notes have not arrived, and
        // the notebook or tag itself may not have arrived (or not exist).
        if(match.path === "/main/notes") {
            selectedNotes = Object.values(notes);
        } else if (match.path === "/main/notebooks/:notebookId/notes") {
            let notebook = notebooks[match.params.notebookId];
            if (notebook) {
                notebookName = notebook.name;
                selectedNotes = notebook.note_ids.map((id) => notes[id]);
            } else {
                notebookName = "Notebook not found";
            }
        } else if (match.path === "/main/tags/:tagId/notes") {
            let tag = tags[match.params.tagId];
            if (tag) {
                notebookName = tag.name;
                selectedNotes = tag.note_ids.map((id) => notes[id]);
            } else {
                // an empty tag list means the tags are still loading
                notebookName = Object.keys(tags).length ? "Tag not found" : "";
            }
        }
        selectedNotes = selectedNotes.filter(Boolean);
        shownNotes = selectedNotes.filter((note) => ComUtil.noteMatches(note, query));

        sortedNotes = shownNotes.length === 0 && query.trim() ? (
            <p className="notesNav__noMatches">No notes match “{query.trim()}”.</p>
        ) : shownNotes.sort((a,b) => {
            // sort by updated at
            return (a.updated_at > b.updated_at ? -1 : 1)}).map((note, idx) => {
                    let path;
                    if(match.path === "/main/notes") {
                        path =`/main/notes/${note.id}`
                    } else if (match.path === "/main/notebooks/:notebookId/notes") {
                        path =`/main/notebooks/${match.params.notebookId}/notes/${note.id}`
                    } else if (match.path === "/main/tags/:tagId/notes") {
                        path =`/main/tags/${match.params.tagId}/notes/${note.id}`
                    }

                    return (
                        <div className="noteNav__LinkContainer" key={idx}>
                            <NavLink 
                                to={path} 
                                style={{ textDecoration: 'none' }} 
                                key={idx}
                                className="noteNavItem"
                                activeClassName="noteNavItem--active">
                                <h2 className={`noteNavItem__title${(note.title || '').trim() ? '' : ' noteNavItem__title--untitled'}`}>
                                    {(note.title || '').trim() || 'Untitled'}
                                </h2>
                                
                                <div className="noteNavItem__bodyContainer">
                                    <p className="noteNavItem__snippet">{ComUtil.snippet(note.body)}</p>
                                </div>
                                
                                <h3 className="noteNavItem__timestamp">Updated {ComUtil.time(note.updated_at)}</h3>
        
                            </NavLink>
                        </div>
                    );
                })
    }

    // Until the first notes and notebooks arrive, say so rather than "There
    // are no notes", and if they never arrive, say that and offer a retry.
    const waiting = load !== "loaded" && (Object.keys(notebooks).length === 0 || Object.keys(notes).length === 0);
    if (waiting && load === "failed") {
        sortedNotes = (
            <div className="notesNav__noMatches" role="alert">
                <p>Couldn't load your notes.</p>
                <button type="button" className="universal__button notesNav__retry" onClick={() => dispatch(loadNotes())}>Try again</button>
            </div>
        );
    } else if (waiting) {
        sortedNotes = <p className="notesNav__noMatches" role="status">Loading your notes…</p>;
    }

    return (
        <div className="notesNav">
            <header className="notesNav__header universal__h2">
                {notebookName}
                <nav className="notesNav__navbar universal__h3">
                    <div className="notesNav__navbar--left">
                        {query.trim() ? `${shownNotes.length} of ${selectedNotes.length}` : selectedNotes.length} notes
                    </div>
                </nav>
                {selectedNotes.length > 0 && (
                    <div className="notesNav__search">
                        <i className="fas fa-search notesNav__search--icon" aria-hidden="true" />
                        <input
                            type="search"
                            className="notesNav__search--input"
                            value={query}
                            onChange={(event) => setQuery(event.currentTarget.value)}
                            onKeyDown={(event) => { if (event.key === 'Escape') setQuery(""); }}
                            placeholder="Search notes"
                            aria-label="Search notes"
                        />
                    </div>
                )}
            </header>
            
            <section className="notesNav__indexSection">
                {sortedNotes}
            </section>
        </div>
    );
}

export default NotesNav;