import ContainerView from '@/layouts/ContainerView';
import React from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import DpaeList from './components/DpaeList';

const DpaeRoutes: React.FC = () => {
  const { t } = useTranslation();
  const { path, url } = useRouteMatch();

  return (
    <ContainerView>
      <Helmet>
        <title>{t('dpae.title')} - Shyfter</title>
      </Helmet>
      <Switch>
        <Route exact path={`${path}`} render={() => <Redirect to={`${url}/list`} />} />
        <Route path={`${path}/list`}>
          <DpaeList />
        </Route>
      </Switch>
    </ContainerView>
  );
};

export default DpaeRoutes;
