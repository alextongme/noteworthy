import React from 'react';
import {NavLink} from 'react-router-dom';
import DemoButton from './DemoButton';
import FloatField from '../utils/FloatField';

class SignupForm extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            email: '',
            password: '',
        };
        this.handleSubmit = this.handleSubmit.bind(this);
        this.handleChange = this.handleChange.bind(this);
    }

    componentWillUnmount() {
        this.props.clearSessionErrors();
    }

    handleChange(field) {
        return ((event) => {
            this.setState({
                [field]: event.currentTarget.value
            });
        });
    }

    handleSubmit(event) {
        event.preventDefault();
        const user = Object.assign({}, this.state);
        this.props.signup(user);
    }

    renderErrors() {
        return (
            <>
                {this.props.errors.map((error, idx) => {
                    return (
                        <p key={idx} className="sessionForm__errors">{error}</p>
                    );
                })}
            </>
        );
    }

    render() {
        return (
            <div className="sessionForm">
                <section className="sessionForm__section--form">
                    <section className="sessionForm__section--header">
                        <NavLink exact to="/" className="sessionForm__home">
                            <img src={window.nLogo} alt="" className="sessionForm__logo" />
                            <h1 className="sessionForm__h1">noteworthy</h1>
                        </NavLink>
                        <h2 className="universal__h3 sessionForm__h3">You can always edit a bad page. You can’t edit a blank page.</h2>
                    </section>

                    <div className="sessionForm__formContainer">
                        <form onSubmit={this.handleSubmit} className="sessionForm__form">
                            <FloatField
                                id="signup-email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                label="Email"
                                className="sessionForm__input"
                                value={this.state.email}
                                onChange={this.handleChange('email')}
                            />
                            <FloatField
                                id="signup-password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                label="New password"
                                hint="At least 6 characters."
                                className="sessionForm__input"
                                value={this.state.password}
                                onChange={this.handleChange('password')}
                            />

                            {this.renderErrors()}

                            <input 
                                type="submit" 
                                className="universal__button sessionForm__button" 
                                value="SIGN UP"
                            />

                        </form>

                        <DemoButton startDemo={this.props.startDemo} />
                    </div>

                    <h2 className="universal__h3 sessionForm__h3--create">
                        Already have an account?
                    </h2>
                    <NavLink 
                            to="/login" 
                            className="universal__h2 sessionForm__signup">
                            Login
                    </NavLink>
                </section>
            </div>
        );
    }
}

export default SignupForm;