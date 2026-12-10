import React from "react";

// Catches a render error anywhere below it and shows a short message instead
// of the blank page React 16 leaves when the whole tree unmounts. The error
// clears when resetKey changes (the router passes the path), so following a
// link recovers without a full reload. It is a prop rather than a React key
// so that navigating does not remount, and refetch, everything below.
export default class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { error: null, resetKey: props.resetKey };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    static getDerivedStateFromProps(props, state) {
        if (props.resetKey !== state.resetKey) {
            return { error: null, resetKey: props.resetKey };
        }
        return null;
    }

    componentDidCatch(error, info) {
        console.error(error, info && info.componentStack);
    }

    render() {
        if (!this.state.error) return this.props.children;

        return (
            <div className="errorBoundary" role="alert">
                <h2 className="universal__h2">Something went wrong.</h2>
                <button
                    type="button"
                    className="universal__button"
                    onClick={() => window.location.reload()}>
                    Reload
                </button>
            </div>
        );
    }
}
