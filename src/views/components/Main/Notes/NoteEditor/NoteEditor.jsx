import React from "react";
import ReactQuill from 'react-quill';
import {NavLink} from 'react-router-dom';
import NoteTags from './NoteTags';
import SlashMenu from './SlashMenu';
import { FORMATS, TOOLBAR_TITLES, countWords, toolbarTitle } from './editorConfig';
import PortfolioLinks from '../../../utils/PortfolioLinks';
import NoteSaver from '../../../../../state/util/noteSaver';

// How long typing has to pause before the note saves.
const SAVE_DELAY_MS = 1000;

const SAVE_STATUS_TEXT = {
    saving: 'Saving…',
    saved: 'Saved',
    retrying: "Couldn't save. Trying again…",
    error: "Couldn't save",
    'too-large': "Couldn't save: this note is too large. Try a smaller image.",
};
const SAVE_FAILED = ['retrying', 'error', 'too-large'];

// *************************** AIRBNB CODING SAMPLE - START ***************************
class NoteEditor extends React.Component {
    constructor(props) {
        super(props);
        const { id, title, body } = props.note;
        this.state = {
            id,
            title,
            body,
            words: 0,
            editor: null,
            saveStatus: null,
            confirmingDelete: false,
            deleteError: false
        };
        this.saver = new NoteSaver({
            id,
            title,
            body,
            read: () => ({ title: this.state.title, body: this.state.body }),
            send: (note, options) => this.props.updateNote(note, options),
            onStatus: (saveStatus) => { if (this.mounted) this.setState({ saveStatus }); },
        });
        this.saveTimer = null;
        this.quill = React.createRef();
        // The full toolbar wraps onto three rows on a phone, and its font,
        // size and color pickers open menus that do not fit. A phone gets one
        // row of the everyday buttons. Read once: Quill builds its toolbar
        // when it mounts.
        this.compactToolbar = window.matchMedia('(max-width: 900px)').matches;
        this.handleQuillChange = this.handleQuillChange.bind(this);
        this.save = this.save.bind(this);
        this.flush = this.flush.bind(this);
        this.flushOnHide = this.flushOnHide.bind(this);
        this.confirmLeave = this.confirmLeave.bind(this);
        this.askToDelete = this.askToDelete.bind(this);
        this.cancelDelete = this.cancelDelete.bind(this);
        this.trash = this.trash.bind(this);
        this.addTag = this.addTag.bind(this);
        this.removeTag = this.removeTag.bind(this);
    }

    handleChange(field) {
        return ((event) => {
            this.setState({
                [field]: event.currentTarget.value
            }, field === 'title' ? () => this.scheduleSave() : undefined);
        });
    }

    handleQuillChange(content, delta, source, editor) {
        const words = countWords(editor.getText());
        if (source === 'user') {
            this.setState({ body: content, words }, () => this.scheduleSave());
        } else {
            // Quill rewrote the loaded note into its own HTML: not an edit.
            this.saver.assumeSaved({ body: content });
            this.setState({ body: content, words });
        }
    }

    // Autosave: save once typing pauses, instead of waiting for a click away.
    scheduleSave() {
        clearTimeout(this.saveTimer);
        this.saveTimer = setTimeout(this.save, SAVE_DELAY_MS);
    }

    save() {
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
        this.saver.save();
    }

    // A phone can close a hidden tab without any more events, so a tab that
    // is hidden or closing sends its last edits now.
    flushOnHide() {
        if (document.visibilityState === 'hidden') this.flush();
    }

    flush() {
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
        return this.saver.flush();
    }

    // Asks "Leave site?" only when an edit could still be lost: a note too
    // big to send with keepalive, still on its way.
    confirmLeave(event) {
        if (this.flush()) return;
        event.preventDefault();
        event.returnValue = '';
    }

    componentDidMount() {
        this.mounted = true;
        // Quill exists only once ReactQuill has mounted; the "/" menu needs it.
        const editor = this.quill.current.getEditor();
        this.setState({ words: countWords(editor.getText()), editor });
        this.titleToolbar(editor.getModule('toolbar').container);
        window.addEventListener('beforeunload', this.confirmLeave);
        window.addEventListener('pagehide', this.flush);
        document.addEventListener('visibilitychange', this.flushOnHide);
    }

    // Quill's buttons are bare icons, so each gets a title: the browser shows
    // it on hover and a screen reader reads it as the button's name. A picker
    // (heading, font, size, colors) gets it on the label that opens it.
    titleToolbar(toolbar) {
        toolbar.querySelectorAll('button, .ql-picker').forEach((control) => {
            const format = [...control.classList]
                .map((name) => name.replace(/^ql-/, ''))
                .find((name) => name in TOOLBAR_TITLES);
            const title = format && toolbarTitle(format, control.value);
            const target = control.matches('.ql-picker') ? control.querySelector('.ql-picker-label') : control;
            if (title && target) target.title = title;
        });
    }

    componentWillUnmount() {
        this.mounted = false;
        window.removeEventListener('beforeunload', this.confirmLeave);
        window.removeEventListener('pagehide', this.flush);
        document.removeEventListener('visibilitychange', this.flushOnHide);
        // Opening another note unmounts this one: save what is still waiting.
        this.save();
    }

    // Deleting can't be undone, so the trash button asks first.
    askToDelete() {
        this.setState({ confirmingDelete: true, deleteError: false });
    }

    cancelDelete() {
        this.setState({ confirmingDelete: false });
    }

    trash() {
        this.saver.stop();
        clearTimeout(this.saveTimer);
        this.props.deleteNote(this.props.note.id).then(
            () => this.props.history.push('/main/notes'),
            () => {
                // The note is still there: keep saving it.
                this.saver.resume();
                this.save();
                if (this.mounted) this.setState({ confirmingDelete: false, deleteError: true });
            }
        );
    }

    addTag(name) {
        this.props.createTag({ name, note_id: this.props.note.id });
    }

    removeTag(tag) {
        this.props.deleteNoteTag({ id: tag.id, note_id: this.props.note.id });
    }

    // *************************** AIRBNB CODING SAMPLE - END ***************************

    render() {
        const modules = {
            toolbar: this.compactToolbar ? [
                ['bold', 'italic', 'underline'],
                [{'list': 'ordered'}, {'list': 'bullet'}, {'list': 'check'}],
                ['blockquote', 'link'],
                ['clean']
            ] : [
                [{ 'header': [1, 2, 3, false] }],
                [{ 'font': [] }],
                [{ 'size': ['small', false, 'large', 'huge'] }],
                ['bold', 'italic', 'underline','strike', 'blockquote', 'code-block'],
                [{'list': 'ordered'}, {'list': 'bullet'}, {'list': 'check'}, {'indent': '-1'}, {'indent': '+1'}],
                [{ 'color': [] }, { 'background': [] }],
                ['link', 'image', 'video'],
                ['clean']
            ],
            };

        const { saveStatus, confirmingDelete, deleteError } = this.state;
        const statusText = deleteError ? "Couldn't delete. Try again." : (SAVE_STATUS_TEXT[saveStatus] || '');
        const statusFailed = deleteError || SAVE_FAILED.includes(saveStatus);

        return (
            <div className="noteEditor">
                <header className="noteEditor__header">
                    <div className="noteEditor__header--left">
                        <i className="fas fa-book noteEditor__icons" />
                        <NavLink to={`/main/notebooks/${this.props.notebook.id}/notes`}>
                        <h2 className="universal__h2 noteEditor__h2--header" >
                            {this.props.notebook.name}
                            </h2>
                        </NavLink>
                    </div>
                    <div className="noteEditor__header--right">
                        <span
                            className={`noteEditor__saveStatus${statusFailed ? ' noteEditor__saveStatus--error' : ''}`}
                            role="status">
                            {statusText}
                        </span>
                        {confirmingDelete ? (
                            <div
                                className="noteEditor__confirmDelete"
                                role="group"
                                aria-label="Delete this note?"
                                onKeyDown={(event) => { if (event.key === 'Escape') this.cancelDelete(); }}>
                                <span className="noteEditor__confirmDelete--text">Delete this note?</span>
                                <button type="button" className="noteEditor__confirmDelete--cancel" onClick={this.cancelDelete} autoFocus>
                                    Cancel
                                </button>
                                <button type="button" className="noteEditor__confirmDelete--delete" onClick={this.trash}>
                                    Delete
                                </button>
                            </div>
                        ) : (
                            <>
                                <button type="button" className="noteEditor__button--move" aria-label="Move note" title="Move note" onClick={() => this.props.moveNote()}>
                                    <i className="far fa-folder-open" aria-hidden="true" />
                                </button>
                                <button type="button" className="noteEditor__button--trash" aria-label="Delete note" title="Delete note" onClick={this.askToDelete}>
                                    <i className="fas fa-trash-alt" aria-hidden="true" />
                                </button>
                            </>
                        )}
                    </div>
                </header>
                <input
                    type='text'
                    className="universal__h2 noteEditor__input--title"
                    value={this.state.title}
                    onChange={this.handleChange('title')}
                    placeholder="Title your note"
                    aria-label="Note title"
                    onBlur={this.save}
                    maxLength="100"
                />
                {/* The toolbar and word count show while the note has focus (CSS :focus-within). */}
                <div
                    className="noteEditor__quillContainer"
                    onBlur={this.save}>
                    <ReactQuill
                        ref={this.quill}
                        theme="snow"
                        value={this.state.body}
                        onChange={this.handleQuillChange}
                        placeholder={"Start your note..."}
                        modules={modules}
                        formats={FORMATS} />
                    {this.state.editor && <SlashMenu quill={this.state.editor} />}
                </div>
                <NoteTags
                    tags={this.props.note.tags}
                    onAdd={this.addTag}
                    onRemove={this.removeTag} />
                <section className="noteEditor__footer">
                    <h3 className="universal__h3 footer__characterLength">
                        {this.state.words} {this.state.words === 1 ? 'word' : 'words'}
                    </h3>
                    <div className='noteEditor__links'>
                        <PortfolioLinks />
                    </div>
                </section>
            </div>
        );
    }
}

export default NoteEditor;
