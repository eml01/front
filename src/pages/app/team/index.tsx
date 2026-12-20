import Error404 from '@/components/Error404';
import { useAppState } from '@/hooks/use-app-state';
import { useAuthState } from '@/hooks/use-auth-state';
import { useRecruitmentEnabled } from '@/hooks/use-recruitment-enabled';
import ContainerView from '@/layouts/ContainerView';
import PayslipImportDetail from '@/pages/app/payslips/components/payslip-import-detail';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature, isCountry } from '@/utils';
import React from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import AppTeamCollaboratorsPage from './collaborators';
import AppTeamPayslipsPage from './payslips';
import AppTeamPendingCollaboratorsPage from './pending-collaborators';
import AppTeamPendingPage from './pending-registrations';
import AppRecruitmentPage from './recruitment';
import RecruitmentUpsell from './recruitment/components/RecruitmentUpsell';
import AppTeamRupHistoryPage from './rup-history';

interface Props {
  userSubscription?: boolean;
  resourceSubscription?: boolean;
}

const AppTeamPage: React.FC<Props> = ({ userSubscription, resourceSubscription }) => {
  const { activeDepartment, features } = useAppState();
  const { userDetails } = useAuthState();
  const { path, url } = useRouteMatch();
  const recruitmentEnabled = useRecruitmentEnabled();
  const { t } = useTranslation(undefined, { useSuspense: false });

  return (
    <React.Fragment>
      <Helmet>
        <title>{t('MENU.TEAM.TITLE')} - Shyfter</title>
      </Helmet>
      <Switch>
        <Route exact path={`${path}`} render={() => <Redirect to={`${url}/collaborators`} />} />
        <Route path={`${path}/collaborators`}>
          <AppTeamCollaboratorsPage />
        </Route>
        {!!userSubscription && (
          <Route path={`${path}/pending-collaborators`}>
            <ContainerView>
              <AppTeamPendingCollaboratorsPage />
            </ContainerView>
          </Route>
        )}
        <Route path={`${path}/pending-registrations`}>
          <ContainerView>
            <AppTeamPendingPage />
          </ContainerView>
        </Route>
        {isCountry(activeDepartment!, ['FR']) && (
          <Route path={`${path}/rup-history`}>
            <AppTeamRupHistoryPage />
          </Route>
        )}
        {hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) &&
          activeDepartment?.access?.documents &&
          userDetails?.params?.params?.payslips_access && (
            <Route exact path={`${path}/payslips`}>
              <AppTeamPayslipsPage />
            </Route>
          )}
        {hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) &&
          activeDepartment?.access?.documents &&
          userDetails?.params?.params?.payslips_access && (
            <Route path={`${path}/payslips/import/:logId`}>
              <PayslipImportDetail />
            </Route>
          )}
        <Route path={`${path}/recruitment`}>
          {recruitmentEnabled ? <AppRecruitmentPage /> : <RecruitmentUpsell />}
        </Route>
        <Route component={() => <Error404 />} />
      </Switch>
    </React.Fragment>
  );
};

export default AppTeamPage;
