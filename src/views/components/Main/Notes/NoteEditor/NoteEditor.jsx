import React from "react";
import ReactQuill from 'react-quill';
import {NavLink} from 'react-router-dom';
import NoteTags from './NoteTags';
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
            length: 0,
            saveStatus: null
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
        this.hideToolbarAndSave = this.hideToolbarAndSave.bind(this);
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
        // Quill counts the newline it always keeps at the end.
        const length = editor.getLength() - 1;
        if (source === 'user') {
            this.setState({ body: content, length }, () => this.scheduleSave());
        } else {
            // Quill rewrote the loaded note into its own HTML: not an edit.
            this.saver.assumeSaved({ body: content });
            this.setState({ body: content, length });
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

    showToolbar() {
        document.getElementsByClassName('ql-snow')[0].classList.add('ql-toolbar--show');
        document.getElementsByClassName('footer__characterLength')[0].classList.add('footer__characterLength--show');
        document.getElementsByClassName('noteEditor__button--trash')[0].classList.add('noteEditor__button--trash--show');
    }

    // Autosaving feature on clicking out of editor
    hideToolbarAndSave() {
        this.save();
        document.getElementsByClassName('ql-snow')[0].classList.remove('ql-toolbar--show');
        document.getElementsByClassName('footer__characterLength')[0].classList.remove('footer__characterLength--show');
        document.getElementsByClassName('noteEditor__button--trash')[0].classList.remove('noteEditor__button--trash--show');
    }

    componentDidMount() {
        this.mounted = true;
        this.setState({ length: this.quill.current.getEditor().getLength() - 1 });
        window.addEventListener('beforeunload', this.confirmLeave);
        window.addEventListener('pagehide', this.flush);
        document.addEventListener('visibilitychange', this.flushOnHide);
    }

    componentWillUnmount() {
        this.mounted = false;
        window.removeEventListener('beforeunload', this.confirmLeave);
        window.removeEventListener('pagehide', this.flush);
        document.removeEventListener('visibilitychange', this.flushOnHide);
        // Opening another note unmounts this one: save what is still waiting.
        this.save();
    }

    trash() {
        this.saver.stop();
        clearTimeout(this.saveTimer);
        this.props.deleteNote(this.props.note.id).then(() => (this.props.history.push('/main/notes') ) );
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
                [{'list': 'ordered'}, {'list': 'bullet'}],
                ['blockquote', 'link'],
                ['clean']
            ] : [
                [{ 'font': [] }],
                [{ 'size': ['small', false, 'large', 'huge'] }],
                ['bold', 'italic', 'underline','strike', 'blockquote', 'code-block'],
                [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
                [{ 'color': [] }, { 'background': [] }],
                ['link', 'image', 'video'],
                ['clean']
            ],
            };
        
        const formats = [
            'font',
            'size',
            'bold', 'italic', 'underline', 'strike', 'blockquote', 'code-block',
            'list', 'bullet', 'indent',
            'color', 'background',
            'link', 'image', 'video'
        ];
    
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
                            className={`noteEditor__saveStatus${SAVE_FAILED.includes(this.state.saveStatus) ? ' noteEditor__saveStatus--error' : ''}${this.state.saveStatus === 'saved' ? ' noteEditor__saveStatus--saved' : ''}`}
                            role="status">
                            {SAVE_STATUS_TEXT[this.state.saveStatus] || ''}
                        </span>
                        <button type="button" className="noteEditor__button--move" aria-label="Move note" title="Move note" onClick={() => this.props.moveNote()}>
                            <i className="far fa-folder-open" aria-hidden="true" />
                        </button>
                        <button type="button" className="noteEditor__button--trash" aria-label="Delete note" title="Delete note" onClick={this.trash}>
                            <i className="fas fa-trash-alt" aria-hidden="true" />
                        </button>
                    </div>
                </header>
                <input
                    type='text'
                    className="universal__h2 noteEditor__input--title" 
                    value={this.state.title} 
                    onChange={this.handleChange('title')}
                    placeholder="Title your note"
                    onBlur={() => this.hideToolbarAndSave() }
                    onFocus={() => this.showToolbar()}
                    maxLength="30"
                />
                <div 
                    className="noteEditor__quillContainer" 
                    onBlur={() => this.hideToolbarAndSave() } 
                    onFocus={() => this.showToolbar()}>
                    <ReactQuill 
                        ref={this.quill}
                        theme="snow"
                        value={this.state.body} 
                        onChange={this.handleQuillChange}
                        placeholder={"Start your note..."}
                        modules={modules}
                        formats={formats} />
                </div>
                <NoteTags
                    tags={this.props.note.tags}
                    onAdd={this.addTag}
                    onRemove={this.removeTag} />
                <section className="noteEditor__footer">
                    <h3 className="universal__h3 footer__characterLength">
                    {this.state.length} / ∞</h3>
                    <div>
                        <a href='https://alextong.me/?utm_source=github&utm_medium=bio&utm_campaign=evergreen&utm_content=footer' aria-label='Alex Tong'>
                            <svg className="noteEditor__button" style={{width: '20px', height: '20px', filter: 'none'}} viewBox="-20 -117 450 450" aria-hidden="true" focusable="false"><path fill="#EF5B2A" fillRule="evenodd" d="M156 4C97 13 35 60 9 115Q1 131 20 127C16 153 20 185 26 202Q29 212 35 212H96Q103 212 103 205C103 178 123 156 149 156C175 156 195 178 195 205Q195 212 202 212H264Q270 212 270 206V168C296 179 334 193 352 191Q356 191 360 186C396 146 413 117 397 84Q388 71 386 82C385 97 375 112 360 116L350 119L335 105V99C335 88 329 80 317 82L311 83L298 71C298 56 301 38 301 33Q301 25 294 29L269 45C229 16 190-1 156 4ZM314 112.5A9.5 9.5 0 1 0 295 112.5A9.5 9.5 0 1 0 314 112.5Z"/></svg>
                        </a>
                        <a href='https://www.linkedin.com/in/alextongme' aria-label='LinkedIn'>
                            <svg className="noteEditor__button" width="18" height="18" viewBox="-2 -2 28 28" aria-hidden="true" focusable="false"><path fill="#000" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 4.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                        </a>
                        <a href='https://github.com/alextongme'>
                            <img src={window.github} alt='github' className="noteEditor__button" />
                        </a>
                    </div>
                </section>
            </div>
        );
    }
}

export default NoteEditor;
