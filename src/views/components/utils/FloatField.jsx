import React from "react";

// A text field whose label sits inside it and moves up once the field has
// focus or a value. The label is a real <label>, so screen readers announce
// it; the placeholder is a single space only so CSS can tell when the field
// is empty (:placeholder-shown). `hint` is extra help under the field.
export default function FloatField({ id, label, hint, className = "", ...input }) {
    const hintId = hint ? `${id}-hint` : undefined;
    return (
        <div className="floatField">
            <div className="floatField__box">
                <input
                    {...input}
                    id={id}
                    placeholder=" "
                    aria-describedby={hintId}
                    className={`universal__input floatField__input ${className}`}
                />
                <label htmlFor={id} className="floatField__label">{label}</label>
            </div>
            {hint && <p id={hintId} className="floatField__hint">{hint}</p>}
        </div>
    );
}
