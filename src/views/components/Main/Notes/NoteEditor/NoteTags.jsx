import React, { useState } from "react";
import { NavLink } from "react-router-dom";

// The name to send when someone types a tag and presses Enter, or null when
// there is nothing to send: a blank box, or a tag the note already has.
export function tagNameToAdd(input, tags) {
    const name = input.trim();
    if (!name) return null;
    if (tags.some((tag) => tag.name === name)) return null;
    return name;
}

const NoteTags = ({ tags, onAdd, onRemove }) => {
    const [input, setInput] = useState("");

    const handleSubmit = (event) => {
        event.preventDefault();
        const name = tagNameToAdd(input, tags);
        if (name) onAdd(name);
        setInput("");
    };

    return (
        <section className="noteEditor__tags">
            <i className="fas fa-tag noteEditor__tags--label" aria-hidden="true" />
            <ul className="noteEditor__tags--list">
                {tags.map((tag) => (
                    <li className="noteEditor__link--tags" key={tag.id}>
                        <NavLink to={`/main/tags/${tag.id}/notes`} className="noteEditor__tags--name">
                            {tag.name}
                        </NavLink>
                        <button
                            type="button"
                            className="noteEditor__tags--remove"
                            aria-label={`Remove tag ${tag.name}`}
                            onClick={() => onRemove(tag)}>
                            <i className="fas fa-times" aria-hidden="true" />
                        </button>
                    </li>
                ))}
            </ul>
            <form onSubmit={handleSubmit} className="noteEditor__form--tag">
                <input
                    type="text"
                    className="noteEditor__form--input"
                    value={input}
                    onChange={(event) => setInput(event.currentTarget.value)}
                    placeholder="Add a tag"
                    aria-label="Add a tag"
                    maxLength="30"
                />
            </form>
        </section>
    );
};

export default NoteTags;
