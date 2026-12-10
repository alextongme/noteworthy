import React from "react";
import { Redirect, Switch, useLocation } from 'react-router-dom';

import Home from "../views/components/Home/Home";
import SignupContainer from '../views/components/Session/SignupContainer';
import LoginContainer from '../views/components/Session/LoginContainer';
import MainContainer from '../views/components/Main/MainContainer'
import ErrorBoundary from '../views/components/utils/ErrorBoundary';

import { GuestRoute, PrivateRoute } from '../state/util/route';

const App = () => {
    const { pathname } = useLocation();
    return (
        <ErrorBoundary resetKey={pathname}>
            <Switch>
                <GuestRoute exact path="/" component={Home} />
                <GuestRoute exact path="/login" component={LoginContainer} />
                <GuestRoute exact path="/signup" component={SignupContainer} />
                <PrivateRoute exact path="/home" component={Home} />
                <PrivateRoute path="/main" component={MainContainer} />
                {/* Any other address: the landing page, which sends a logged-in user on to their notes. */}
                <Redirect to="/" />
            </Switch>
        </ErrorBoundary>
    );
}

export default App;