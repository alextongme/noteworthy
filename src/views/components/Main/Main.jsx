import React from "react";
import { Link, Redirect, Route, Switch } from "react-router-dom";

import Modal from './Modal/Modal';
import Sidebar from "./Sidebar/Sidebar";
import Notebooks from './Notebooks/Notebooks';
import NotebooksIntro from "./Notebooks/NotebooksIntro/NotebooksIntro";

import NotesNav from "./Notes/NotesNav/NotesNav";
import NotesIntro from "./Notes/NotesIntro/NotesIntro";
import NoteEditorContainer from "./Notes/NoteEditor/NoteEditorContainer";

import Tags from './Tags/Tags'

import { PrivateRoute } from '../../../state/util/route';

// Every page under /main. Any other /main address goes to the notes list.
const MAIN_PAGES = [
    '/main/notebooks',
    '/main/notebooks/:notebookId/notes',
    '/main/notebooks/:notebookId/notes/:noteId',
    '/main/notes',
    '/main/notes/:noteId',
    '/main/tags',
    '/main/tags/:tagId/notes',
    '/main/tags/:tagId/notes/:noteId',
];

// A path that ends in /notes/<id> has a note open.
const OPEN_NOTE = /\/notes\/\d+\/?$/;

class Main extends React.Component {
    constructor(props) {
        super(props);
        this.state = { menuOpen: false };
        this.openMenu = this.openMenu.bind(this);
        this.closeMenu = this.closeMenu.bind(this);
        this.closeOnEscape = this.closeOnEscape.bind(this);
    }

    componentDidMount() {
        this.props.fetchNotes();
        this.props.fetchNotebooks();
        this.props.fetchTags();
        document.addEventListener('keydown', this.closeOnEscape);
    }

    componentDidUpdate(prevProps) {
        // Following a link in the phone menu closes it.
        if (prevProps.location.pathname !== this.props.location.pathname && this.state.menuOpen) {
            this.closeMenu();
        }
    }

    componentWillUnmount() {
        document.removeEventListener('keydown', this.closeOnEscape);
    }

    openMenu() {
        this.setState({ menuOpen: true });
    }

    closeMenu() {
        this.setState({ menuOpen: false });
    }

    closeOnEscape(event) {
        if (event.key === 'Escape' && this.state.menuOpen) this.closeMenu();
    }

    render() {
        const { pathname } = this.props.location;
        const noteOpen = OPEN_NOTE.test(pathname);
        const listPath = pathname.replace(/\/\d+\/?$/, '');

        // On a phone only one panel fits, so data-mobile-view says which one
        // shows: the list, or the open note. It is a data attribute and not a
        // class because the dark mode toggle adds its class to this element by
        // hand, and React would wipe that class when it rewrote className.
        return (
            <div className="main" data-mobile-view={noteOpen ? 'note' : 'list'}>
                <header className="main__mobileBar">
                    <button
                        type="button"
                        className="main__mobileMenuBtn"
                        aria-label="Open menu"
                        aria-expanded={this.state.menuOpen}
                        onClick={this.openMenu}>
                        <i className="fas fa-bars" aria-hidden="true"></i>
                    </button>
                    {noteOpen ? (
                        <Link to={listPath} className="main__mobileBack">
                            <i className="fas fa-chevron-left" aria-hidden="true"></i> Back to notes
                        </Link>
                    ) : (
                        <span className="main__mobileTitle">noteworthy</span>
                    )}
                </header>
                {this.state.menuOpen && <div className="main__backdrop" onClick={this.closeMenu} />}
                <Modal />
                {/* <Dropdown /> */}
                <Sidebar mobileOpen={this.state.menuOpen} onCloseMobile={this.closeMenu} />

                {/* just notebooks */}
                <PrivateRoute
                    exact path='/main/notebooks'
                    component={Notebooks}
                />

                {/* show all notes this notebook contains */}
                <PrivateRoute
                    path='/main/notebooks/:notebookId/notes'
                    component={NotesNav}
                />

                <PrivateRoute
                    exact path='/main/notebooks/:notebookId/notes'
                    component={NotebooksIntro}
                />

                <PrivateRoute
                    exact path='/main/notebooks/:notebookId/notes/:noteId'
                    component={NoteEditorContainer}
                />

                {/* show all notes nav, and a specific note when clicked */}
                <PrivateRoute
                    path='/main/notes'
                    component={NotesNav} />

                <PrivateRoute
                    exact path='/main/notes'
                    component={NotesIntro} />

                <PrivateRoute
                    exact path='/main/notes/:noteId'
                    component={NoteEditorContainer} />

                {/* show all tags */}
                <PrivateRoute
                    exact path='/main/tags'
                    component={Tags} />

                {/* show all notes associated with tags */}
                <PrivateRoute
                    path='/main/tags/:tagId/notes'
                    component={NotesNav}
                />
                <PrivateRoute
                    exact path='/main/tags/:tagId/notes/:noteId'
                    component={NoteEditorContainer}
                />

                <Switch>
                    <Route exact path={MAIN_PAGES} />
                    <Redirect to="/main/notes" />
                </Switch>
        </div>
        );
    }
};

export default Main;
