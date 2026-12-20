import { ConfigProvider } from 'antd';
import enUS from 'antd/lib/locale/en_US';
import esES from 'antd/lib/locale/es_ES';
import frFR from 'antd/lib/locale/fr_FR';
import nlNL from 'antd/lib/locale/nl_NL';
import moment from 'moment';
import React from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import 'react-phone-input-2/lib/style.css';
import { Redirect, Route, Switch } from 'react-router-dom';
import './../node_modules/react-grid-layout/css/styles.css';
import './../node_modules/react-resizable/css/styles.css';
import './App.scss';
import Error404 from './components/Error404';
import PrivateRoute from './components/PrivateRoute';
import { PusherProvider } from './components/PusherProvider';
import AppPage from './pages/app';
import CaptureLandingPage from './pages/public/recruitment/capture';
import CareersPage from './pages/public/recruitment/careers';
import CareersApplyPage from './pages/public/recruitment/careers/ApplyPage';
import CandidatePortalPage from './pages/public/recruitment/portal';
import InterviewFormPage from './pages/public/recruitment/interview';
import TrialPage from './pages/public/recruitment/trial';
import ChangePassword from './pages/change-password';
import ForgotPasswordPage from './pages/forgot-password';
import LoginPage from './pages/login';
import OfferPage from './pages/offers';
import PricingOfferPage from './pages/pricing-offer';
import QuotePage from './pages/quotes';
import SchedulePage from './pages/schedule';
import SelfServicePage from './pages/self-service';
import SubscribePage from './pages/subscribe';
import './styles/antdesign.less';

type TLanguages = 'fr' | 'en' | 'nl' | 'es';

const languages = {
  fr: frFR,
  en: enUS,
  nl: nlNL,
  es: esES,
};

const App: React.FC = () => {
  const {
    i18n: { language },
  } = useTranslation(undefined, { useSuspense: true });

  moment.locale(language || 'en', {
    week: {
      dow: 1,
    },
  });

  return (
    <PusherProvider>
      <ConfigProvider locale={languages[language as TLanguages]}>
        <Helmet htmlAttributes={{ lang: language }} />
        <Switch>
          <Route exact path="/login">
            <LoginPage />
          </Route>
          <Route exact path="/forgot-password">
            <ForgotPasswordPage />
          </Route>
          <Route exact path="/change-password">
            <ChangePassword />
          </Route>
          <Route exact path="/subscribe/:id">
            <SubscribePage />
          </Route>
          <Route exact path="/schedule/:token">
            <SchedulePage />
          </Route>
          <Route exact path="/self-service/:hash">
            <SelfServicePage />
          </Route>
          <Route exact path="/quotes/:hash">
            <QuotePage />
          </Route>
          <Route exact path="/pricing-offer/:token">
            <PricingOfferPage />
          </Route>
          <Route exact path="/offers/:hash">
            <OfferPage />
          </Route>
          <Route exact path="/capture/:slug">
            <CaptureLandingPage />
          </Route>
          <Route exact path="/careers/apply">
            <CareersApplyPage />
          </Route>
          <Route exact path="/careers">
            <CareersPage />
          </Route>
          <Route exact path="/companies/:slug/apply">
            <CareersApplyPage />
          </Route>
          <Route exact path="/companies/:slug">
            <CareersPage />
          </Route>
          <Route path="/portal">
            <CandidatePortalPage />
          </Route>
          <Route exact path="/interview-form/:publicToken">
            <InterviewFormPage />
          </Route>
          <Route exact path="/trial/:token">
            <TrialPage />
          </Route>
          <PrivateRoute path="/app" component={AppPage} />
          <Route exact path="/" render={() => <Redirect to="/app" />} />
          <Route component={() => <Error404 />} />
        </Switch>
      </ConfigProvider>
    </PusherProvider>
  );
};

export default App;
