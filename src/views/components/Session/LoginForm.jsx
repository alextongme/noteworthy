import React from 'react';
import { NavLink } from 'react-router-dom';
import DemoButton from './DemoButton';
import FloatField from '../utils/FloatField';

class LoginForm extends React.Component {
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
        this.props.login({
            email: this.state.email,
            password: this.state.password
        });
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
                        <h3 className="universal__h3 sessionForm__h3">Never miss a roar.</h3>
                    </section>

                    <div className="sessionForm__formContainer">
                        <form onSubmit={this.handleSubmit} className="sessionForm__form">
                            <FloatField
                                id="login-email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                label="Email"
                                className="sessionForm__input"
                                value={this.state.email}
                                onChange={this.handleChange('email')}
                            />
                            <FloatField
                                id="login-password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                label="Password"
                                className="sessionForm__input"
                                value={this.state.password}
                                onChange={this.handleChange('password')}
                            />

                            {this.renderErrors()}

                            <input 
                                type="submit" 
                                className="universal__button sessionForm__button" 
                                value="LOG IN"
                            />

                        </form>

                        <DemoButton startDemo={this.props.startDemo} />
                    </div>

                    <h2 className="universal__h3 sessionForm__h3--create">
                        Don't have an account?
                    </h2>
                    <NavLink 
                        to="/signup" 
                        className="universal__h2 sessionForm__signup">
                        Create Account
                    </NavLink>
                </section>
            </div>
        );
    }
}

export default LoginForm;