import React, { useState, useEffect } from "react";
import { NavLink, useHistory, useRouteMatch } from 'react-router-dom';
import {matchPath} from 'react-router';
import { useDispatch, useSelector } from "react-redux";
import * as ComUtil from '../../utils/utils';
import { ALEX_TONG, RHINO } from '../../utils/PortfolioLinks';

import { logout } from '../../../../state/actions/session';
import { openModal } from '../../../../state/actions/modal';
import {createNote} from '../../../../state/actions/note';
import {updateDefaultNotebook} from '../../../../state/actions/notebook';

const Sidebar = ({ mobileOpen = false, onCloseMobile = () => {} }) => {
    const notebooks = useSelector(state => Object.values(state.entities.notebooks));
    const users = useSelector(state => state.entities.users);
    const session = useSelector(state => state.session.id);
    const dispatch = useDispatch();

    const currentUser = users[session];
    let history = useHistory();
    let match = useRouteMatch("/main/notes/:noteId");
    let match2 = useRouteMatch("/main/notebooks/:notebookId/notes/:noteId/");

    const note = {
        title: "Untitled",
        body: ""
    }

    // A class, like the dark mode toggle, so the column widths stay in the
    // stylesheet, where they can change with the screen size.
    function toggleSidebar() {
        const main = document.getElementsByClassName("main")[0];
        if (main) main.classList.toggle("main--sidebar-collapsed");
    }

    function closeMobileSidebar() {
        onCloseMobile();
    }

    const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('tongula-mode') === 'true');

    useEffect(() => {
        const main = document.getElementsByClassName("main")[0];
        if (main && isDarkMode) main.classList.add("main--dark-mode");
    }, []);

    function darkMode() {
        const main = document.getElementsByClassName("main")[0];
        if (main) main.classList.toggle("main--dark-mode");
        const newValue = !isDarkMode;
        setIsDarkMode(newValue);
        localStorage.setItem('tongula-mode', newValue);
    }

    function darkModeLink() {
        return (<button type="button" className="sidebar__navlink" onClick={darkMode}>
            <i className={`fas fa-${isDarkMode ? 'sun' : 'moon'} sidebar__icons`} aria-hidden="true" />
            <span className="sidebar__titles">{isDarkMode ? 'Light Mode' : 'Tongula Mode'}</span>
        </button>);
    }
    
    function createNoteAndRedirect() {
        closeMobileSidebar();
        dispatch(createNote(note)).then((obj) => {
            let noteId = obj.note.id;
            return (history.push(`/main/notes/${noteId}`))
        })
    }

    function defaultNbChange(event) {
        
        const defaultNbId = parseInt(event.target.value);
        dispatch(updateDefaultNotebook(defaultNbId));
        // Done choosing: drop focus so the row doesn't stay highlighted.
        event.target.blur();
    }

    function notebookSelector() {
        
        if(notebooks === undefined || notebooks.length === 0) {
            ////////// ****** why does this piece of code cause infinite loop?
            // history.push(`/main/notes`);
            
            return (
                <button type="button" className="sidebar__navlink"
                    onClick={() => dispatch(openModal("Create notebook"))}>
                    <i className="fas fa-chalkboard-teacher sidebar__icons" aria-hidden="true" />
                    <span className="sidebar__titles">
                        Make a new notebook!
                    </span>
                </button>);
        } else {
            
             return (
                <>
                    <div className="custom__select sidebar__navlink">
                        <i className="fas fa-chalkboard-teacher sidebar__icons"></i>    
                        <select 
                            name="notebook" 
                            className="sidebar__titles"
                            onChange={defaultNbChange}
                            value={currentUser.default_notebook_id}
                            >
                            <option disabled>Select a default notebook</option>
                            
                            {notebooks.map((notebook, idx) => {
                                return (<option key={idx} value={notebook.id}>{notebook.name}</option>);
                            })}
                        </select>
                    </div>
                    <button
                            type="button"
                            className="sidebar__navlink"
                            onClick={createNoteAndRedirect}>
                            <i className="far fa-edit sidebar__icons" aria-hidden="true"></i>
                            <span className="sidebar__titles">New note</span>
                    </button>
                    <NavLink 
                        to="/main/notebooks" 
                        className="sidebar__navlink"
                        activeClassName="sidebar__navlink--active">
                        <i className="fas fa-book sidebar__icons"></i>
                        <h3 className="sidebar__titles">Notebooks</h3>
                    </NavLink>
                    <NavLink
                        to={`/main/notes`}
                        className="sidebar__navlink" 
                        activeClassName="sidebar__navlink--active">

                        <i className="fas fa-sticky-note sidebar__icons" /> 
                        <h3 className="sidebar__titles">Notes</h3>
                    </NavLink>
                    <NavLink
                        to={`/main/tags`}
                        className="sidebar__navlink" 
                        activeClassName="sidebar__navlink--active">

                        <i className="fas fa-tags sidebar__icons"></i>
                        <h3 className="sidebar__titles">Tags</h3>
                    </NavLink>
                </>);
        }
    }

    return (
        <div className={`sidebar ${mobileOpen ? 'sidebar--mobile-open' : ''}`}>
                <NavLink 
                    to="/home" 
                    className="sidebar__navlink" 
                    activeClassName="sidebar__navlink--active">
                    <img src={window.nLogo} alt="" className="sidebar__image--logo" />
                    <h1 
                        className="sidebar__logo">
                        noteworthy
                    </h1>
                </NavLink>

                <div className="sidebar__navlink sidebar__navlink--disable">
                    {ComUtil.isGuest(currentUser)
                        ? <img src={ComUtil.GUEST_PHOTO} alt="" className="sidebar__icons sidebar__avatar" />
                        : <i className="fas fa-user-circle sidebar__icons" />}
                    <h3 
                        className="sidebar__titles">
                        {ComUtil.displayName(currentUser)}
                    </h3>
                    {/* <i className="fas fa-chevron-circle-down chevron-down--sidebar" /> */}
                </div>

                {/* <div className="sidebar__navlink sidebar__navlink--disable">
                    <i className="fas fa-atlas sidebar__icons" />
                    <h3 className="sidebar__titles">Default notebook</h3>
                </div> */}

                {/* search input bar */}
                {/* <input 
                    className="sidebar__search" 
                    placeholder="search not functional" 
                /> */}
                
                {notebookSelector()}

                {darkModeLink()}

            {/* The way back to alextong.me from every signed-in screen; the
                footer rhino shows only on the landing page and in an open note. */}
            <a href={ALEX_TONG} target="_blank" rel="noopener" className="sidebar__navlink">
                <svg className="sidebar__icons sidebar__rhino" viewBox="-20 -117 450 450" aria-hidden="true" focusable="false">
                    <path fill="#EF5B2A" fillRule="evenodd" d={RHINO} />
                </svg>
                <span className="sidebar__titles">alextong.me</span>
            </a>

            <button type="button" className="sidebar__navlink" onClick={ () => dispatch(logout()) }>
                <i className="fas fa-sign-out-alt sidebar__icons" aria-hidden="true" />
                <span className="sidebar__titles">Logout</span>
            </button>

            <button type="button" className="sidebar__navlink sidebar__navlink--expand" onClick={toggleSidebar} aria-label="Collapse or expand the sidebar">
                <i className="fas fa-arrows-alt-h sidebar__icons" aria-hidden="true"></i>
            </button>
        </div>
    );
}

export default Sidebar;