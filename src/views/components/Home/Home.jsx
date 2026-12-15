import React, { useState, useEffect, useRef } from "react";
import { useSelector, useDispatch } from 'react-redux';

import { NavLink } from 'react-router-dom';
import Typist from "react-typist";

import HeaderIntro from "./HeaderIntro/HeaderIntro";
import DemoButton from "../Session/DemoButton";
import FloatField from "../utils/FloatField";
import PortfolioLinks from "../utils/PortfolioLinks";
import { Savanna, ManeShards, PawTrail } from "../utils/Savanna";
import { signup, startDemo } from '../../../state/actions/session';

// Keys typed into a field are text, not page navigation: W or S in the
// signup form must not scroll the page.
export function isTypingTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!target.isContentEditable;
}

// The headline types itself out. With reduced motion asked for, it shows whole.
export function prefersReducedMotion() {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function Home() {
    // Redux selectors
    const currentUser = useSelector((state) => state.session.id );
    const errors = useSelector((state) => state.errors.session );

    // Redux dispatch
    const dispatch = useDispatch();

    // Ref for snap container
    const snapRef = useRef(null);
    const [reduceMotion] = useState(prefersReducedMotion);

    // WASD / arrow key navigation
    useEffect(() => {
        function handleKeyDown(e) {
            const container = snapRef.current;
            if (!container || isTypingTarget(e.target)) return;
            const down = e.key === 'ArrowDown' || e.key === 's' || e.key === 'S';
            const up = e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W';
            if (!down && !up) return;
            // Go to the next or previous section's top, wherever free scrolling left off
            const containerTop = container.getBoundingClientRect().top;
            const offsets = Array.from(container.children, (s) => s.getBoundingClientRect().top - containerTop);
            const offset = down ? offsets.find((o) => o > 1) : offsets.filter((o) => o < -1).pop();
            if (offset !== undefined) container.scrollBy({ top: offset, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [reduceMotion]);

    // State vars
    const [password, setPassword] = useState('');
    const [email, setEmail] = useState('');
    // Errors show in the hero too, once DEMO has been pressed there; the
    // signup form's own copy is four screens down.
    const [demoTried, setDemoTried] = useState(false);
    let signupSheet;
    let errorOutputs;

    const mapper = {
        "email" : setEmail,
        "password" : setPassword
    }

    function handleChange(field) {
        return ((event) => {
            mapper[field](event.currentTarget.value);
        });
    }

    function handleSubmit(event) {
        event.preventDefault();
        const user = {
            "email": email,
            "password": password
        };
        dispatch(signup(user));
    }

    function tryDemo() {
        setDemoTried(true);
        return dispatch(startDemo());
    }

    errorOutputs = (
        <>
            {errors.map((error, idx) => 
                <p key={idx} className="universal__h3 home__errors">{error}</p> 
            )}
        </>
    );


    if (!currentUser) {
        signupSheet = (<li className="home__content home__content--fifth">
            <section className="home__fifthDiv__section--left">
                <h1 className="universal__h1 home__fifthDiv__h1">
                    Sign up for Noteworthy Today
                </h1>
                <h2 className="universal__h2 home__fifthDiv__h2">
                    Capture ideas and inspiration from anywhere and manage tasks with ease.
                </h2>
            </section>

            <section className="home__fifthDiv__section--right">
                <form onSubmit={handleSubmit} 
                className="home__fifthDiv__signupForm">
                    <FloatField
                        id="home-signup-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        label="Email"
                        className="home__signupForm__input"
                        value={email}
                        onChange={handleChange('email')}
                    />
                    <FloatField
                        id="home-signup-password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        label="New password"
                        hint="At least 6 characters."
                        className="home__signupForm__input"
                        value={password}
                        onChange={handleChange('password')}
                    />

                    {errorOutputs}

                    <input 
                        type="submit" 
                        className="universal__button home__signupForm__button" 
                        value="SIGN UP"
                    />
                </form>
            </section>

            <footer className="home__fifthDiv__footer">
                <div className="home__fifthDiv__footerLeft">
                    <img src={window.nLogo} alt="" className="home__fifthDiv__footerLogo" />
                    <span className="home__fifthDiv__footerName">noteworthy</span>
                </div>
                <div className="home__fifthDiv__footerRight">
                    <PortfolioLinks />
                </div>
            </footer>
        </li>)
    } else {
        signupSheet = (<li className="home__content home__content--fifth">
            <footer className="home__fifthDiv__footer">
                <div className="home__fifthDiv__footerLeft">
                    <img src={window.nLogo} alt="" className="home__fifthDiv__footerLogo" />
                    <span className="home__fifthDiv__footerName">noteworthy</span>
                </div>
                <div className="home__fifthDiv__footerRight">
                    <PortfolioLinks />
                </div>
            </footer>
        </li>)
    }

    return (
            <div className="home">
                <nav className="home__navbar">
                    <div className="home__navbar--left">
                        <NavLink exact to="/">
                            <img src={window.nLogo} alt="noteworthy home" className="home__image--logo" />
                        </NavLink>

                        <h1 className="home__h1--logo">noteworthy</h1>
                    </div>
                    <HeaderIntro className="home-authentication-component" />
                </nav>

                <ul className="home__snapContainer" ref={snapRef}>
                    <li className="home__content home__content--first">
                        <Savanna time="day" />
                        <section className="home__content--left">
                            {reduceMotion ? (
                                <div className="home__h1--left">
                                    Notes<br />worthy<br />for any moment.
                                </div>
                            ) : (
                                <Typist className="home__h1--left">
                                    Notes<Typist.Delay ms={300} />
                                    <br />
                                    worthy
                                    <Typist.Delay ms={300} />
                                    <br />
                                    for any moment.
                                </Typist>
                            )}
                            <h2 className="home__h2--left universal__h2">
                                A new editor, made for the Kings and Queens of all the jungles. Write, organize and tag your notes from any browser. With Noteworthy, you'll never need a pen.
                            </h2>
                            
                            <div className="home__heroActions">
                                <NavLink to="/signup" className="home__signupButton universal__button">SIGN UP</NavLink>
                                {!currentUser && (
                                    <DemoButton startDemo={tryDemo} label="TRY THE DEMO" className="home__demoButton" />
                                )}
                            </div>
                            {demoTried && <div role="alert">{errorOutputs}</div>}
                        </section>
                        <section className="home__content--right">
                            <img src={window.lionHome} alt="" className="home__image--rick" />
                            <ManeShards />

                        </section>

                        <div className="home__scrollHint">
                            <div className="home__scrollHint__keys">
                                <span className="home__scrollHint__key">W</span>
                                <div className="home__scrollHint__row">
                                    <span className="home__scrollHint__key">A</span>
                                    <span className="home__scrollHint__key">S</span>
                                    <span className="home__scrollHint__key">D</span>
                                </div>
                            </div>
                            <span className="home__scrollHint__label">or arrow keys to navigate</span>
                        </div>
                    </li>

                    <li className="home__content home__content--second">
                            <Savanna time="sunset" birds />
                            <div className="home__secondDiv__copy">
                                <h1 className="home__secondDiv__h1">
                                    Focus on what matters most.
                                </h1>

                                <section className="home__secondDiv__section">
                                    <div className="home__secondDiv__feature">
                                        <h2 className="home__secondDiv__featureTitle">
                                            <i className="fas fa-pen-fancy home__secondDiv__featureIcon" />
                                            Rich text
                                        </h2>
                                        <p className="home__secondDiv__featureText">
                                            Fonts, sizes, lists, code blocks, colors, links, pictures and YouTube videos.
                                        </p>
                                    </div>
                                    <div className="home__secondDiv__feature">
                                        <h2 className="home__secondDiv__featureTitle">
                                            <i className="fas fa-save home__secondDiv__featureIcon" />
                                            Saves as you type
                                        </h2>
                                        <p className="home__secondDiv__featureText">
                                            Your note saves whenever you pause, and the editor tells you when it has.
                                        </p>
                                    </div>
                                    <div className="home__secondDiv__feature">
                                        <h2 className="home__secondDiv__featureTitle">
                                            <i className="fas fa-folder home__secondDiv__featureIcon" />
                                            Notebooks and tags
                                        </h2>
                                        <p className="home__secondDiv__featureText">
                                            Keep notes in notebooks, move them between notebooks, and tag them to find related notes.
                                        </p>
                                    </div>
                                </section>
                            </div>

                            <figure className="browserFrame home__secondDiv__preview">
                                <div className="browserFrame__bar" aria-hidden="true">
                                    <span className="browserFrame__dot" />
                                    <span className="browserFrame__dot" />
                                    <span className="browserFrame__dot" />
                                    <span className="browserFrame__address">noteworthy</span>
                                </div>
                                <img
                                    src="/images/editor-preview.jpg"
                                    width="1280"
                                    height="800"
                                    loading="lazy"
                                    className="browserFrame__image"
                                    alt="The Noteworthy editor: the notes list beside an open note with bold, italic, underlined and struck-through text, a quote and a tag."
                                />
                            </figure>
                    </li>

                    <li className="home__content home__content--third">
                        <Savanna time="dusk" />
                        <section className="home__thirdDiv__top">
                            <i className="fas fa-globe-americas home__thirdDiv__img" />
                            <h1 className="home__thirdDiv__h1">
                                At work, at home, and everywhere in between
                            </h1>
                            <h2 className="home__thirdDiv__h2">
                                Noteworthy is and will always be <strong>free</strong>. No plans, no pricing, no catch. Just notes.
                            </h2>
                        </section>

                        <section className="home__thirdDiv__cards">
                            <div className="home__thirdDiv__card">
                                <h3 className="home__thirdDiv__cardTitle">On your phone</h3>
                                <p className="home__thirdDiv__cardText">The editor fits a phone screen, with one row of the everyday buttons.</p>
                            </div>
                            <div className="home__thirdDiv__card">
                                <h3 className="home__thirdDiv__cardTitle">Tongula Mode</h3>
                                <p className="home__thirdDiv__cardText">A dark theme for late-night writing, one click away in the sidebar.</p>
                            </div>
                            <div className="home__thirdDiv__card">
                                <h3 className="home__thirdDiv__cardTitle">Try it first</h3>
                                <p className="home__thirdDiv__cardText">Press DEMO for your own copy of the sample notes. No sign-up needed.</p>
                            </div>
                        </section>
                    </li>

                    <li className="home__content home__content--fourth">
                        <Savanna time="night" />
                        <h1 className="home__fourthDiv__h1">
                            How It Works
                        </h1>
                        <p className="home__fourthDiv__subtitle">Get started in under 60 seconds. No credit card, no downloads, no nonsense.</p>

                        <section className="home__fourthDiv__stepsContainer">
                            <div className="home__fourthDiv__steps home__fourthDiv__steps--1">
                                <div className="home__fourthDiv__stepNumber">1</div>
                                <i className="fas fa-user-plus home__fourthDiv__icons" />
                                <h2 className="home__fourthDiv__h2">
                                    SIGN UP
                                </h2>
                                <h3 className="home__fourthDiv__h3">
                                    Create your free account in seconds. No credit card required — just an email and a password.
                                </h3>
                            </div>
                            <div className="home__fourthDiv__steps home__fourthDiv__steps--2">
                                <div className="home__fourthDiv__stepNumber">2</div>
                                <i className="fas fa-pen-nib home__fourthDiv__icons" />
                                <h2 className="home__fourthDiv__h2">
                                    ADD CONTENT
                                </h2>
                                <h3 className="home__fourthDiv__h3">
                                    Type notes with rich formatting, embed YouTube videos, add code snippets, or just jot down quick thoughts.
                                </h3>
                            </div>
                            <div className="home__fourthDiv__steps home__fourthDiv__steps--3">
                                <div className="home__fourthDiv__stepNumber">3</div>
                                <i className="fas fa-tags home__fourthDiv__icons" />
                                <h2 className="home__fourthDiv__h2">
                                    STAY ORGANIZED
                                </h2>
                                <h3 className="home__fourthDiv__h3">
                                    Group notes into notebooks, and tag them to find related notes across notebooks.
                                </h3>
                            </div>
                            <div className="home__fourthDiv__steps home__fourthDiv__steps--4">
                                <div className="home__fourthDiv__stepNumber">4</div>
                                <i className="fas fa-dumbbell home__fourthDiv__icons" />
                                <h2 className="home__fourthDiv__h2">
                                    GET THINGS DONE
                                </h2>
                                <h3 className="home__fourthDiv__h3">
                                    Manage projects, track meeting notes, set up workflows, and crush your to-do list like a pro.
                                </h3>
                            </div>
                        </section>

                        <PawTrail whenSeen count={14} className="home__fourthDiv__trail" />
                    </li>

                    {signupSheet}
                </ul>
            </div>
    );
}