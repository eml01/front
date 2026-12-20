import ContainerView from '@/layouts/ContainerView';
import { IDepartment } from '@/types/department.model';
import React from 'react';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import AlertsPage from './alerts';
import ConfigListPage from './config';
import ConfigFormPage from './config/ConfigFormPage';
import AssignmentPage from './config/AssignmentPage';
import ClosurePage from './config/ClosurePage';
import DashboardPage from './dashboard';
import EmployeeDetailPage from './employee';

interface Props {
  department?: IDepartment;
}

const AppReportsAnnualization: React.FC<Props> = ({ department }) => {
  const { path, url } = useRouteMatch();

  return (
    <Switch>
      <Route exact path={`${path}`} render={() => <Redirect to={`${url}/dashboard`} />} />
      <Route exact path={`${path}/dashboard`}>
        <ContainerView>
          <DashboardPage />
        </ContainerView>
      </Route>
      <Route exact path={`${path}/alerts`}>
        <ContainerView>
          <AlertsPage />
        </ContainerView>
      </Route>
      <Route exact path={`${path}/config`}>
        <ContainerView>
          <ConfigListPage />
        </ContainerView>
      </Route>
      <Route exact path={`${path}/config/new`}>
        <ContainerView>
          <ConfigFormPage />
        </ContainerView>
      </Route>
      <Route exact path={`${path}/config/:configId/edit`}>
        <ContainerView>
          <ConfigFormPage />
        </ContainerView>
      </Route>
      <Route exact path={`${path}/config/:configId/employees`}>
        <ContainerView>
          <AssignmentPage />
        </ContainerView>
      </Route>
      <Route exact path={`${path}/config/:configId/closure`}>
        <ContainerView>
          <ClosurePage />
        </ContainerView>
      </Route>
      <Route exact path={`${path}/employee/:assignmentId`}>
        <ContainerView>
          <EmployeeDetailPage />
        </ContainerView>
      </Route>
    </Switch>
  );
};

export default AppReportsAnnualization;
