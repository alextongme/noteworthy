import React, {useEffect} from 'react';
import NotebookItemContainer from './NotebookItem/NotebookItemContainer';
import { useDispatch, useSelector } from "react-redux";
import { openModal } from '../../../../state/actions/modal';
import { fetchNotebooks } from '../../../../state/actions/notebook';
import { fetchNotes } from '../../../../state/actions/note';

// Laid out like the Tags view: one card per notebook (card_grid.scss).
const Notebooks = () => {
    const dispatch = useDispatch();
    useEffect(() => {
        dispatch(fetchNotebooks());
        dispatch(fetchNotes());
    }, []);

    const notebooks = useSelector(state => Object.values(state.entities.notebooks));

    return (
        <div className="cardGrid">
            <section className="cardGrid__header">
                <i className="fas fa-book cardGrid__header--icon" aria-hidden="true"></i>
                <h2 className="universal__h2">Notebooks</h2>
                <button
                    type="button"
                    className="notebooks__button--add"
                    onClick={() => dispatch(openModal("Create notebook"))}>
                    <i className="fas fa-plus" aria-hidden="true" /> New notebook
                </button>
            </section>

            <section className="cardGrid__grid">
                {notebooks.map((notebook) => (
                    <NotebookItemContainer key={notebook.id} notebook={notebook} />
                ))}
            </section>
        </div>
    );
};

export default Notebooks;
