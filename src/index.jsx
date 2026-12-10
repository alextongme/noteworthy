import 'regenerator-runtime/runtime';
import React from 'react';
import ReactDOM from 'react-dom';
import configureStore from './state/store/store';
import Root from './routes/root';
import { checkSession } from './state/util/sessionApi';
import { setUnauthorizedHandler } from './state/util/apiHelper';
import { sessionEndedHandler } from './state/util/sessionEnded';
import 'react-quill/dist/quill.snow.css';
import './styles/index.scss';

// Image paths the components read at render. They were set by an inline
// script in index.html, which the CSP's script-src now blocks.
window.lionHome = '/images/lionHome.png';
window.nLogo = '/images/logo.png';
window.github = '/images/github.png';

document.addEventListener('DOMContentLoaded', async () => {
  let store;

  try {
    const currentUser = await checkSession();
    if (currentUser && currentUser.id) {
      const preloadedState = {
        entities: {
          users: { [currentUser.id]: currentUser }
        },
        session: { id: currentUser.id }
      };
      store = configureStore(preloadedState);
    } else {
      store = configureStore();
    }
  } catch (e) {
    store = configureStore();
  }

  setUnauthorizedHandler(sessionEndedHandler(store));

  window.getState = store.getState;

  const root = document.getElementById('root');
  ReactDOM.render(<Root store={store} />, root);
});
