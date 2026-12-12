import React from "react";
import { NavLink } from 'react-router-dom';
import DropdownContainer from '../../Dropdown/DropdownContainer';
import * as ComUtil from '../../../utils/utils';
import { CardCover, CoverButtons, coverUrl } from '../../CardCover/CardCover';

// One notebook card. The name's link covers the card and opens the
// notebook's notes; the actions button sits above it with rename and delete.
class NotebookItem extends React.Component {
    constructor(props) {
        super(props);
        this.state = { dropdown: false };

        this.toggleDropdown = this.toggleDropdown.bind(this);
        this.toggleNextDropdown = this.toggleNextDropdown.bind(this);
    }

    // Closes the menu when a menu item opens the rename modal.
    toggleNextDropdown() {
        this.setState((state) => ({ dropdown: !state.dropdown }));
    }

    toggleDropdown() {
        this.props.editNotebookId(this.state.dropdown ? null : this.props.notebook.id);
        this.setState((state) => ({ dropdown: !state.dropdown }));
    }

    render() {
        const { notebook } = this.props;
        const count = notebook.note_ids.length;
        const cover = coverUrl('notebooks', notebook);

        return (
            <div className={`cardGrid__card cardGrid__card--${notebook.id % 8}${cover ? ' cardGrid__card--cover' : ''}`}>
                {cover && <CardCover src={cover} />}
                <NavLink
                    to={`/main/notebooks/${notebook.id}/notes`}
                    className="cardGrid__link">
                    {notebook.name}
                </NavLink>

                <p className="cardGrid__meta">
                    {count} {count === 1 ? 'note' : 'notes'} · updated {ComUtil.time(notebook.updated_at)}
                </p>

                <section className="cardGrid__footer">
                    <div className="notebooks__actions">
                        <button
                            type="button"
                            className="cardGrid__icon"
                            aria-haspopup="true"
                            aria-expanded={this.state.dropdown}
                            aria-label={`Actions for ${notebook.name}`}
                            title="Rename or delete"
                            onClick={this.toggleDropdown}>
                            <i className="fas fa-ellipsis-h" aria-hidden="true" />
                        </button>
                        {this.state.dropdown && (
                            <DropdownContainer
                                toggleDropdown={this.toggleDropdown}
                                toggleNextDropdown={this.toggleNextDropdown}
                                notebookId={notebook.id} />
                        )}
                    </div>
                    <CoverButtons
                        name={notebook.name}
                        hasCover={Boolean(cover)}
                        onChange={(dataUrl) => this.props.setNotebookCover(notebook.id, dataUrl)} />
                </section>
            </div>
        );
    }
}

export default NotebookItem;
