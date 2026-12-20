import React from 'react';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import AutomationPage from './automation';
import CareersPageSettings from './careers-page';
import EmailTemplatesPage from './email-templates';
import FormBuilderPage from './form-builder';
import JobTemplatesPage from './job-templates';
import PipelinesPage from './pipelines';
import ScorecardsPage from './scorecards';
import TrialSettingsPage from './trial';

const SettingsPage: React.FC = () => {
  const { path, url } = useRouteMatch();

  return (
    <Switch>
      <Route exact path={path}>
        <Redirect to={`${url}/pipelines`} />
      </Route>
      <Route path={`${path}/pipelines`}>
        <PipelinesPage />
      </Route>
      <Route path={`${path}/form-builder`}>
        <FormBuilderPage />
      </Route>
      <Route path={`${path}/email-templates`}>
        <EmailTemplatesPage />
      </Route>
      <Route path={`${path}/automation`}>
        <AutomationPage />
      </Route>
      <Route path={`${path}/scorecards`}>
        <ScorecardsPage />
      </Route>
      <Route path={`${path}/job-templates`}>
        <JobTemplatesPage />
      </Route>
      <Route path={`${path}/careers-page`}>
        <CareersPageSettings />
      </Route>
      <Route path={`${path}/trial`}>
        <TrialSettingsPage />
      </Route>
      <Route>
        <Redirect to={`${url}/pipelines`} />
      </Route>
    </Switch>
  );
};

export default SettingsPage;
