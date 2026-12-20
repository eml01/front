import axios from 'axios';
import moment from 'moment';
import 'moment-timezone';
import React, { Suspense, useEffect, useReducer } from 'react';
import ReactDOM from 'react-dom';
import TagManager from 'react-gtm-module';
import { I18nextProvider } from 'react-i18next';
import { BrowserRouter } from 'react-router-dom';
import { UNAUTHORIZED_EVENT } from './api';
import App from './App';
import ReactQueryProvider from './ReactQueryProvider';
import { setToken } from './actions';
import ErrorBoundary from './components/ErrorBoundary';
import { showPayrollLockRefusal } from './components/PayrollLockRefusal';
import SSpin from './components/SSpin';
import ScrollToTop from './components/ScrollToTop';
import TrackScreen from './components/TrackScreen';
import AuthContext, { initialState } from './context';
import './i18n';
import i18n from './i18n';
import './index.css';
import { initMatomo } from './lib/matomo';
import { initAnalytics } from './lib/posthog';
import reducer from './reducer';
import './sentry';
import * as serviceWorker from './serviceWorker';

moment.tz.setDefault('Atlantic/Reykjavik');

const tagManagerArgs = {
  gtmId: 'GTM-MWHZB62',
};

const Root: React.FC = () => {
  const [state, dispatch] = useReducer(reducer, initialState);

  const contextValue = {
    state,
    dispatch,
  };

  useEffect(() => {
    const responseInterceptor = axios.interceptors.response.use(
      (response) => {
        if (response.headers['x-git-sha']) {
          dispatch({
            type: 'SET_GIT_SHA',
            payload: response.headers['x-git-sha'],
          });
        }
        return response;
      },
      async (error) => {
        if (error.response?.status === 401) {
          setToken(dispatch, null);
        }
        // 423 : periode de paie verrouillee. Un intercepteur plutot qu'un ajout
        // dans chaque appel, parce que le refus peut venir du planning, des
        // pointages ou des absences, et que plusieurs de ces appels annulent
        // leur modification sans rien afficher.
        if (error.response?.status === 423 && error.response?.data?.payrollLock) {
          showPayrollLockRefusal(error.response.data);
        }
        if (error.response?.status === 402) {
          dispatch({
            type: 'SET_TRIAL_END_DATE',
            payload: 0,
          });
          dispatch({
            type: 'SET_BLOCKED',
            payload: false,
          });
        }
        return Promise.reject(error);
      },
    );

    // 401 from the fetch helpers (src/api): same sign-out as the axios interceptor above.
    const onUnauthorized = () => setToken(dispatch, null);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);

    const accessToken = localStorage.getItem('accessToken');
    if (accessToken) {
      setToken(dispatch, accessToken);
    }

    const impersonateToken = sessionStorage.getItem('impersonateToken');
    const impersonateDepartmentId = sessionStorage.getItem('impersonateDepartmentId');

    if (impersonateToken) {
      setToken(dispatch, impersonateToken, true, impersonateDepartmentId);
    } else {
      TagManager.initialize(tagManagerArgs);
      initAnalytics();
      initMatomo();
    }

    return () => {
      axios.interceptors.response.eject(responseInterceptor);
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    };
  }, []);

  return (
    <AuthContext.Provider value={contextValue}>
      <I18nextProvider i18n={i18n}>
        <BrowserRouter>
          <ScrollToTop />
          <TrackScreen />
          <ReactQueryProvider>
            <App />
          </ReactQueryProvider>
        </BrowserRouter>
      </I18nextProvider>
    </AuthContext.Provider>
  );
};

ReactDOM.render(
  //<React.StrictMode>
  <ErrorBoundary>
    <Suspense fallback={<SSpin spinning={true} style={{ width: '100%', height: '100vh' }} />}>
      <Root />
    </Suspense>
  </ErrorBoundary>,
  //</React.StrictMode>,
  document.getElementById('root'),
);

// If you want your app to work offline and load faster, you can change
// unregister() to register() below. Note this comes with some pitfalls.
// Learn more about service workers: https://bit.ly/CRA-PWA
serviceWorker.unregister();
