import React from 'react';
import { PawTrail } from '../utils/Savanna';

// The DEMO button on the login and signup pages. Render's free plan takes
// about 30 seconds to wake the server, so while the request runs the button
// says so and can't be pressed again (each press would start another demo).
class DemoButton extends React.Component {
    constructor(props) {
        super(props);
        this.state = { waiting: false };
        this.start = this.start.bind(this);
    }

    componentDidMount() {
        this.mounted = true;
    }

    componentWillUnmount() {
        this.mounted = false;
    }

    start() {
        if (this.state.waiting) return;
        this.setState({ waiting: true });
        Promise.resolve(this.props.startDemo()).finally(() => {
            // A demo that started has already moved the page on.
            if (this.mounted) this.setState({ waiting: false });
        });
    }

    render() {
        const { waiting } = this.state;
        return (
            <button
                type="button"
                className="universal__button sessionForm__button sessionForm__button--demo"
                onClick={this.start}
                disabled={waiting}
                aria-busy={waiting}>
                {waiting ? <>Waking the server…<PawTrail walking count={4} /></> : 'DEMO'}
            </button>
        );
    }
}

export default DemoButton;
