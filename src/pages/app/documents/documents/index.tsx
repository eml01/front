import { useAppState } from '@/hooks/use-app-state';
import ContainerView from '@/layouts/ContainerView';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import React from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import Document from './[documentId]';
import DocumentZones from './[documentId]/zones';
import DocumentsList from './components/documents-list';
import DocumentTemplatesList from './templates';
import DocumentTemplate from './templates/[templateId]';
import DocumentTemplateZones from './templates/[templateId]/zones';

const AppDocuments: React.FC = () => {
  const { t } = useTranslation();
  const { activeDepartment, features } = useAppState();
  const { path, url } = useRouteMatch();

  return (
    <ContainerView>
      <Helmet>
        <title>{t('GLOBAL.DOCUMENTS')} - Shyfter</title>
      </Helmet>
      <Switch>
        <Route exact path={`${path}`} render={() => <Redirect to={`${url}/all`} />} />
        <Route path={`${path}/all`}>
          <DocumentsList />
        </Route>
        {hasFeature(features, FeatureSlug.TEMPLATES) && activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/templates/:templateId/zones`}>
            <DocumentTemplateZones />
          </Route>
        )}
        {hasFeature(features, FeatureSlug.TEMPLATES) && activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/templates/:templateId`}>
            <DocumentTemplate />
          </Route>
        )}
        {hasFeature(features, FeatureSlug.TEMPLATES) && activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/templates`}>
            <DocumentTemplatesList />
          </Route>
        )}
        {activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/:documentId/zones`}>
            <DocumentZones />
          </Route>
        )}
        {activeDepartment?.accountType !== 'RGPD' && (
          <Route path={`${path}/:documentId`}>
            <Document />
          </Route>
        )}
      </Switch>
    </ContainerView>
  );
};

export default AppDocuments;
