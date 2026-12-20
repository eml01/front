import Error404 from '@/components/Error404';
import { useAppState } from '@/hooks/use-app-state';
import ContainerView from '@/layouts/ContainerView';
import { IDepartment } from '@/types/department.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature, isCountry } from '@/utils';
import React from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import ChecklistAuditsPage from '../hours/checklist-audits';
import AppReportsActivityReports from './activity-reports';
import AppReportsAiReporting from './ai-reports';
import AppReportsAnnualization from './annualization';
import AppReportsAttendanceSheets from './attendance-sheets';
import AppReportsCategoryReport from './category-report';
import AppReportsHrSheetExports from './hr-sheet-exports';
import AppReportsHrSheets from './hr-sheets';
import AppReportsLeaveReports from './leave-reports';
import AppReportsPayFrance from './pay-france';
import AppReportsPayPeriods from './pay-periods';
import AppReportsPaySheet from './pay-periods/[id]';
import AppReportTimesheets from './timesheets';

interface Props {
  department?: IDepartment;
}

const AppReportsPage: React.FC<Props> = ({ department }) => {
  const { path, url } = useRouteMatch();
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { access } = department || {};
  const { features, featuresContext } = useAppState();

  return (
    <React.Fragment>
      <Helmet>
        <title>{t('MENU.REPORTS.TITLE')} - Shyfter</title>
      </Helmet>
      <Switch>
        <Route exact path={`${path}`} render={() => <Redirect to={`${url}/hr-sheets`} />} />
        {access?.reports && (
          <Route path={`${path}/timesheets`}>
            <ContainerView>
              <AppReportTimesheets />
            </ContainerView>
          </Route>
        )}
        {hasFeature(features, FeatureSlug.PAY_REPORTS) &&
          department?.accountType !== 'RGPD' &&
          access?.reports &&
          isCountry(department!, ['FR']) && (
            <Route exact path={`${path}/pay-periods`}>
              <ContainerView>
                <AppReportsPayPeriods />
              </ContainerView>
            </Route>
          )}
        {hasFeature(features, FeatureSlug.PAY_REPORTS) &&
          department?.accountType !== 'RGPD' &&
          access?.reports &&
          isCountry(department!, ['FR']) && (
            <Route path={`${path}/pay-periods/:payPeriodId`}>
              <ContainerView>
                <AppReportsPaySheet />
              </ContainerView>
            </Route>
          )}
        {hasFeature(features, FeatureSlug.PAY_REPORTS) &&
          department?.accountType !== 'RGPD' &&
          access?.reports &&
          isCountry(department!, ['FR']) && (
            <Route path={`${path}/pay-periods/:payPeriodId/absences`}>
              <ContainerView>
                <AppReportsPaySheet />
              </ContainerView>
            </Route>
          )}
        {hasFeature(features, FeatureSlug.PAY_REPORTS) &&
          department?.accountType !== 'RGPD' &&
          access?.reports &&
          isCountry(department!, ['FR']) && (
            <Route path={`${path}/pay-france`}>
              <AppReportsPayFrance department={department} />
            </Route>
          )}
        {department?.accountType !== 'RGPD' && access?.reports && isCountry(department!, ['FR']) && (
          <Route path={`${path}/annualization`}>
            <AppReportsAnnualization department={department} />
          </Route>
        )}
        {department?.accountType !== 'RGPD' && access?.timesheets && (
          <Route path={`${path}/hr-sheets`}>
            <ContainerView containerStyle={{ borderTopLeftRadius: 0 }}>
              <AppReportsHrSheets />
            </ContainerView>
          </Route>
        )}
        {department?.accountType !== 'RGPD' && access?.timesheets && (
          <Route path={`${path}/hr-sheet-exports`}>
            <ContainerView>
              <AppReportsHrSheetExports />
            </ContainerView>
          </Route>
        )}
        {hasFeature(features, FeatureSlug.ATTENDENCE_SHEETS) && access?.reports && (
          <Route path={`${path}/service-sheets`}>
            <ContainerView>
              <AppReportsAttendanceSheets />
            </ContainerView>
          </Route>
        )}
        {access?.reports && hasFeature(features, FeatureSlug.AI_SHYFTIE) && (
          <Route path={`${path}/ai-reports`}>
            <ContainerView>
              <AppReportsAiReporting />
            </ContainerView>
          </Route>
        )}
        {hasFeature(features, FeatureSlug.ACTIVITY_REPORTS) && department?.accountType !== 'RGPD' && access?.reports && (
          <Route path={`${path}/activity-reports`}>
            <ContainerView>
              <AppReportsActivityReports />
            </ContainerView>
          </Route>
        )}
        {hasFeature(features, FeatureSlug.ACTIVITY_REPORTS) && department?.accountType !== 'RGPD' && access?.reports && (
          <Route path={`${path}/category-report`}>
            <ContainerView>
              <AppReportsCategoryReport />
            </ContainerView>
          </Route>
        )}
        {hasFeature(features, FeatureSlug.LEAVE_REPORTS) && access?.reports && (
          <Route path={`${path}/leave-reports`}>
            <ContainerView>
              <AppReportsLeaveReports />
            </ContainerView>
          </Route>
        )}
        {hasFeature(features, FeatureSlug.CHECKLIST) && (
          <Route path={`${path}/checklist-audits`}>
            <ContainerView>
              <ChecklistAuditsPage />
            </ContainerView>
          </Route>
        )}
        <Route component={() => <Error404 />} />
      </Switch>
    </React.Fragment>
  );
};

export default AppReportsPage;
