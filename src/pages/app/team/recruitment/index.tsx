import Error404 from '@/components/Error404';
import React from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import AccessGate from './components/AccessGate';
import { useRecruitmentAccess } from './hooks/useRecruitmentAccess';
import RecruitmentLayout from './RecruitmentLayout';
import DashboardPage from './pages/dashboard';
import AnalyticsPage from './pages/analytics';
import CandidatesPage from './pages/candidates';
import InterviewsPage from './pages/interviews';
import JobsPage from './pages/jobs';
import JobDetailPage from './pages/jobs/JobDetail';
import JobFormPage from './pages/jobs/JobFormPage';
import PipelineBoardPage from './pages/pipeline';
import SettingsPage from './pages/settings';
import TalentPoolPage from './pages/talent-pool';

const AppRecruitmentPage: React.FC = () => {
  const { path } = useRouteMatch();
  const { t } = useTranslation('recruitment');
  const access = useRecruitmentAccess();

  return (
    <AccessGate access={access}>
      <Helmet>
        <title>{t('MENU_ENTRY')} - Shyfter</title>
      </Helmet>
      <RecruitmentLayout>
        <Switch>
          <Route exact path={`${path}`}>
            <DashboardPage />
          </Route>
          <Route path={`${path}/pipeline`}>
            <PipelineBoardPage />
          </Route>
          <Route path={`${path}/candidates`}>
            <CandidatesPage />
          </Route>
          <Route exact path={`${path}/jobs`}>
            <JobsPage />
          </Route>
          <Route exact path={`${path}/jobs/new`}>
            <JobFormPage />
          </Route>
          <Route exact path={`${path}/jobs/:jobId/edit`}>
            <JobFormPage />
          </Route>
          <Route exact path={`${path}/jobs/:jobId`}>
            <JobDetailPage />
          </Route>
          <Route path={`${path}/interviews`}>
            <InterviewsPage />
          </Route>
          <Route path={`${path}/talent-pool`}>
            <TalentPoolPage />
          </Route>
          <Route path={`${path}/analytics`}>
            <AnalyticsPage />
          </Route>
          <Route path={`${path}/settings`}>
            <SettingsPage />
          </Route>
          <Route exact path={`${path}/index`} render={() => <Redirect to={path} />} />
          <Route component={() => <Error404 />} />
        </Switch>
      </RecruitmentLayout>
    </AccessGate>
  );
};

export default AppRecruitmentPage;
