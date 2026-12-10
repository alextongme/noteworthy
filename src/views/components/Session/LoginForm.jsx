import React from 'react';
import { NavLink } from 'react-router-dom';
import DemoButton from './DemoButton';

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
                <section className="sessionForm__section--form threed">
                    <section className="sessionForm__section--header">
                        <img src={window.nLogo} className="sessionForm__logo" />
                        <h1 className="sessionForm__h1">noteworthy</h1>
                        <h3 className="universal__h3 sessionForm__h3">Never miss a roar.</h3>
                    </section>

                    <div className="sessionForm__formContainer">
                        <form onSubmit={this.handleSubmit} className="sessionForm__form">
                            
                            <input 
                                type="email" 
                                autoComplete="email"
                                className="universal__input sessionForm__input" 
                                value={this.state.email} 
                                onChange={this.handleChange('email')} placeholder="Email" 
                            />

                            <input 
                                type="password"
                                autoComplete="current-password"
                                className="universal__input sessionForm__input" 
                                value={this.state.password} 
                                onChange={this.handleChange('password')} placeholder="Password" 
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