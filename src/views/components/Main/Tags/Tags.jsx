import { useDispatch, useSelector } from "react-redux";
import React from 'react';
import { deleteTag, setTagCover } from '../../../../state/actions/tag';
import { CardCover, CoverButtons, coverUrl } from '../CardCover/CardCover';

import {NavLink} from 'react-router-dom';

const Tags = (props) => {
    const tagsObj = useSelector(state => Object.values(state.entities.tags));
    const dispatch = useDispatch();

    const tagBoxes = () => {
        // A tag no note uses any more is hidden, not deleted: rendering
        // should never change data.
        return tagsObj.filter((tag) => tag.note_ids.length > 0).map((tag) => {
            const cover = coverUrl('tags', tag);
            return (
                <div className={`cardGrid__card cardGrid__card--${tag.id % 8}${cover ? ' cardGrid__card--cover' : ''}`} key={tag.id}>
                    {cover && <CardCover src={cover} />}
                    <NavLink 
                        to={`/main/tags/${tag.id}/notes`}
                        className="cardGrid__link">
                        {tag.name}
                    </NavLink>

                    <h2 className="universal__h2 cardGrid__meta">{tag.note_ids.length} {tag.note_ids.length === 1 ? 'note' : 'notes'}</h2>

                    <section className="cardGrid__footer">
                        <button
                            type="button"
                            className="cardGrid__icon"
                            aria-label={`Delete tag ${tag.name}`}
                            title="Delete tag"
                            onClick={() => dispatch(deleteTag(tag.id))}>
                            <i className="fas fa-trash-alt" aria-hidden="true" />
                        </button>
                        <CoverButtons
                            name={tag.name}
                            hasCover={Boolean(cover)}
                            onChange={(dataUrl) => dispatch(setTagCover(tag.id, dataUrl))} />
                    </section>
                </div>
            );
        });
    }

    return (
        <div className="cardGrid">
            <section className="cardGrid__header">
                <i className="fas fa-tag cardGrid__header--icon" aria-hidden="true"></i>
                <h2 className="universal__h2">Tags</h2>
            </section>

            <section className="cardGrid__grid">
                {tagBoxes()}
            </section>
        </div>

    );

};

export default Tags;