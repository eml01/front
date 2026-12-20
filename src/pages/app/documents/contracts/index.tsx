import { useAppState } from '@/hooks/use-app-state';
import ContainerView from '@/layouts/ContainerView';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import React from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import SignaturesList from '../signatures';
import Contract from './[contractId]';
import ContractZones from './[contractId]/zones';
import ContractsList from './components/ContractsList';
import ContractTemplatesList from './templates';
import ContractTemplate from './templates/[templateId]';
import ContractTemplateZones from './templates/[templateId]/zones';

const ContractsRoutes: React.FC = () => {
  const { t } = useTranslation();
  const { path, url } = useRouteMatch();
  const { activeDepartment, features } = useAppState();

  return (
    <ContainerView>
      <Helmet>
        <title>{t('GLOBAL.CONTRACTS')} - Shyfter</title>
      </Helmet>
      <Switch>
        <Route exact path={`${path}`} render={() => <Redirect to={`${url}/all`} />} />
        <Route path={`${path}/all`}>
          <ContractsList />
        </Route>
        {hasFeature(features, FeatureSlug.TEMPLATES) && activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/templates/:templateId/zones`}>
            <ContractTemplateZones />
          </Route>
        )}
        {hasFeature(features, FeatureSlug.TEMPLATES) && activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/templates/:templateId`}>
            <ContractTemplate />
          </Route>
        )}
        {hasFeature(features, FeatureSlug.TEMPLATES) && activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/templates`}>
            <ContractTemplatesList />
          </Route>
        )}
        {hasFeature(features, FeatureSlug.SIGNATURES) && activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/signatures`}>
            <SignaturesList />
          </Route>
        )}
        {activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/:contractId/zones`}>
            <ContractZones />
          </Route>
        )}
        {activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/:contractId`}>
            <Contract />
          </Route>
        )}
      </Switch>
    </ContainerView>
  );
};

export default ContractsRoutes;
