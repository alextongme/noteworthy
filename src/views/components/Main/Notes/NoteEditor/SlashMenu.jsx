import React from 'react';
import { filterCommands, slashQuery } from './editorConfig';

// Quill's key codes for the keys the menu takes while it is open.
const ENTER = 13;
const ESCAPE = 27;
const UP = 38;
const DOWN = 40;

// Matches .slashMenu in note_editor.scss: room the menu needs on screen.
const MENU_WIDTH = 200;
const MENU_HEIGHT = 240;

// Typing "/" at the start of a line or after a space opens a list of formats
// at the cursor. Typing narrows it, arrows move, Enter or a click applies,
// Escape or a click elsewhere closes it.
class SlashMenu extends React.Component {
    constructor(props) {
        super(props);
        // query is what was typed after the "/", or null while the menu is closed.
        this.state = { query: null, active: 0, position: null };
        this.handleTextChange = this.handleTextChange.bind(this);
        this.handleSelectionChange = this.handleSelectionChange.bind(this);
    }

    componentDidMount() {
        const { quill } = this.props;
        quill.on('text-change', this.handleTextChange);
        quill.on('selection-change', this.handleSelectionChange);
        // Quill runs the first binding that handles a key, and its own Enter
        // binding would split the line. addBinding puts ours last, so each is
        // moved to the front. Returning true lets the key go on to Quill.
        this.bindings = [
            [ENTER, () => this.pick(filterCommands(this.state.query)[this.state.active])],
            [UP, () => this.move(-1)],
            [DOWN, () => this.move(1)],
            [ESCAPE, () => this.close()],
        ].map(([key, action]) => {
            quill.keyboard.addBinding({ key }, () => {
                if (this.state.query === null) return true;
                action();
                return false;
            });
            const list = quill.keyboard.bindings[key];
            const binding = list.pop();
            list.unshift(binding);
            return binding;
        });
    }

    componentWillUnmount() {
        const { quill } = this.props;
        quill.off('text-change', this.handleTextChange);
        quill.off('selection-change', this.handleSelectionChange);
        this.bindings.forEach((binding) => {
            const list = quill.keyboard.bindings[binding.key];
            list.splice(list.indexOf(binding), 1);
        });
    }

    // A screen reader reads the highlighted command while the cursor stays in the note.
    componentDidUpdate() {
        const { root } = this.props.quill;
        if (this.state.query === null) root.removeAttribute('aria-activedescendant');
        else root.setAttribute('aria-activedescendant', `slashMenu-${this.state.active}`);
    }

    // What was typed after the "/" before the cursor, or null.
    currentQuery() {
        const { quill } = this.props;
        const range = quill.getSelection();
        if (!range || range.length > 0) return null;
        const [, offset] = quill.getLine(range.index);
        return slashQuery(quill.getText(range.index - offset, offset));
    }

    // Opened from the edit rather than the key press: Android keyboards
    // often report the key as "Unidentified". It opens only on the "/"
    // itself, so after Escape it stays closed while the user types on.
    handleTextChange(delta, oldDelta, source) {
        const query = this.currentQuery();
        if (this.state.query !== null) this.show(query);
        else if (source === 'user' && query === '') this.show(query);
    }

    // Clicking elsewhere, or leaving the note, closes the menu.
    handleSelectionChange() {
        if (this.state.query !== null) this.show(this.currentQuery());
    }

    show(query) {
        if (query === null || filterCommands(query).length === 0) return this.close();
        this.setState({ query, active: 0, position: this.position(query) });
    }

    close() {
        this.setState({ query: null });
    }

    move(step) {
        const count = filterCommands(this.state.query).length;
        this.setState(({ active }) => ({ active: (active + step + count) % count }));
    }

    // Swaps the typed "/hea" for the format. Every call passes 'user', so the
    // note saves it like any other edit.
    pick(command) {
        const { quill } = this.props;
        const { index } = quill.getSelection();
        const start = index - this.state.query.length - 1;
        // A new undo step, so one undo takes back the command and brings back "/hea".
        quill.history.cutoff();
        quill.deleteText(start, index - start, 'user');
        quill.format(command.format, command.value, 'user');
        this.close();
    }

    // Under the "/", so it stays put while the user types, or above it when
    // there's no room below (a phone's keyboard takes half the screen). Kept
    // inside the screen's right edge.
    position(query) {
        const { quill } = this.props;
        const caret = quill.getBounds(quill.getSelection().index - query.length - 1);
        const box = quill.container.getBoundingClientRect();
        const view = window.visualViewport;
        const screenBottom = view ? view.offsetTop + view.height : window.innerHeight;
        const left = Math.max(8, Math.min(box.left + caret.left, window.innerWidth - MENU_WIDTH - 8));
        const below = box.top + caret.bottom + MENU_HEIGHT <= screenBottom;
        return { left, top: box.top + (below ? caret.bottom : caret.top), below };
    }

    render() {
        const { query, active, position } = this.state;
        if (query === null) return null;
        return (
            <ul
                className={`slashMenu${position.below ? '' : ' slashMenu--above'}`}
                style={{ left: position.left, top: position.top }}
                role="listbox"
                aria-label="Formats">
                {filterCommands(query).map((command, i) => (
                    <li
                        key={command.label}
                        id={`slashMenu-${i}`}
                        className={`slashMenu__item${i === active ? ' slashMenu__item--active' : ''}`}
                        role="option"
                        aria-selected={i === active}
                        onMouseEnter={() => this.setState({ active: i })}
                        // mousedown, not click, and no default: the note keeps
                        // focus (the keys only reach the menu through it, and
                        // leaving it would save the half-typed "/hea").
                        onMouseDown={(event) => { event.preventDefault(); this.pick(command); }}>
                        <span className="slashMenu__hint" aria-hidden="true">{command.hint}</span>
                        {command.label}
                    </li>
                ))}
            </ul>
        );
    }
}

export default SlashMenu;
