import React from "react";
import ReactQuill from 'react-quill';
import {NavLink} from 'react-router-dom';

// How long typing has to pause before the note saves.
const SAVE_DELAY_MS = 1000;

// *************************** AIRBNB CODING SAMPLE - START ***************************
class NoteEditor extends React.Component {
    constructor(props) {
        super(props);
        const { id, title, body } = props.note;
        this.state = {
            id,
            title,
            body,
            name: "",
            length: 0
        };
        // What the server has, so a save goes out only when something changed.
        this.lastSaved = { title, body };
        this.saveTimer = null;
        this.quill = React.createRef();
        // The full toolbar wraps onto three rows on a phone, and its font,
        // size and color pickers open menus that do not fit. A phone gets one
        // row of the everyday buttons. Read once: Quill builds its toolbar
        // when it mounts.
        this.compactToolbar = window.matchMedia('(max-width: 900px)').matches;
        this.handleQuillChange = this.handleQuillChange.bind(this);
        this.save = this.save.bind(this);
        this.hideToolbarAndSave = this.hideToolbarAndSave.bind(this);
        this.trash = this.trash.bind(this);
        this.handleTagSubmit = this.handleTagSubmit.bind(this);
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
            this.lastSaved.body = content;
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
        const { id, title, body } = this.state;
        if (this.deleted) return;
        if (title === this.lastSaved.title && body === this.lastSaved.body) return;
        this.lastSaved = { title, body };
        this.props.updateNote({ id, title, body });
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
        this.setState({ length: this.quill.current.getEditor().getLength() - 1 });
        // Autosaving feature on closing app
        window.addEventListener('beforeunload', this.save);
    }

    componentWillUnmount() {
        window.removeEventListener('beforeunload', this.save);
        // Opening another note unmounts this one: save what is still waiting.
        this.save();
    }

    componentDidUpdate(prevProps, prevState) {
        if(this.props.note.tags !== prevProps.note.tags) {
            this.props.fetchNotes();
        }
    }

    trash() {
        this.deleted = true;
        clearTimeout(this.saveTimer);
        this.props.deleteNote(this.props.note.id).then(() => (this.props.history.push('/main/notes') ) );
    }

    handleTagSubmit(event) {
        event.preventDefault();
        let tempTag = {
            name: this.state.name,
            note_id: this.props.noteId
        };
        const tag = Object.assign({}, tempTag);
        this.props.createTag(tag);
        this.setState({
            name: ""
        })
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
                        <i className="far fa-folder-open noteEditor__button--move" onClick={() => this.props.moveNote()} />
                        <i className="fas fa-trash-alt noteEditor__button--trash" onClick={this.trash} />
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
                <section className="noteEditor__footer">
                    <h3 className="universal__h3 footer__characterLength">
                    {this.state.length} / ∞</h3>
                    <div>
                        <a href='https://alextong.me/'>
                            <img src="/images/count_circle.png" alt='website' className="noteEditor__button" style={{borderRadius: '50%', width: '20px', height: '20px', objectFit: 'cover', filter: 'none'}} />
                        </a>
                        <a href='https://github.com/alextongme/'>
                            <img src={window.github} alt='github' className="noteEditor__button" />
                        </a>
                    </div>
                </section>
            </div>
        );
    }
}

export default NoteEditor;
