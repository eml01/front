import React from 'react';
import { Route, Switch, useRouteMatch } from 'react-router-dom';
import JobTemplatesList from './JobTemplatesList';
import TemplateFormPage from './TemplateFormPage';

const JobTemplatesPage: React.FC = () => {
  const { path } = useRouteMatch();
  return (
    <Switch>
      <Route exact path={path}>
        <JobTemplatesList />
      </Route>
      <Route exact path={`${path}/new`}>
        <TemplateFormPage />
      </Route>
      <Route exact path={`${path}/:templateId/edit`}>
        <TemplateFormPage />
      </Route>
    </Switch>
  );
};

export default JobTemplatesPage;
