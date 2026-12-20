import AppContext from '@/pages/app/context';
import { IDepartment } from '@/types/department.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature, isCountry, isTrial } from '@/utils';
import { Menu } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import NewBadge from '../components/NewBadge';

interface Props {
  department?: IDepartment;
}

const MenuReports: React.FC<Props> = (props) => {
  const { department, ...otherProps } = props;
  const { access } = department || {};
  const {
    state: { hrPartners, features },
  } = useContext(AppContext);
  const { t } = useTranslation(undefined, { useSuspense: false });

  return (
    <Menu style={{ maxHeight: 'calc(100vh - 80px - var(--v4-banner, 0px))', overflowY: 'auto' }} {...otherProps}>
      <Menu.ItemGroup title={t('MENU.REPORTS.TITLE')}>
        {access?.reports && (
          <Menu.Item key="timesheets">
            <NavLink activeClassName="is-active" to="/app/reports/timesheets" className="menu_reports_timesheets">
              {t('REPORTS.CONTROL_OF_SERVICES.TITLE')}
            </NavLink>
          </Menu.Item>
        )}
        {hasFeature(features, FeatureSlug.PAY_REPORTS) &&
          department?.accountType !== 'RGPD' &&
          isCountry(department!, ['FR']) &&
          !isTrial(department!) && (
            <Menu.Item key="pay-periods">
              <NavLink activeClassName="is-active" to="/app/reports/pay-periods" className="menu_reports_pay-periods">
                {t('REPORTS.PAY_PERIODS.TITLE')}
              </NavLink>
            </Menu.Item>
          )}
        {hasFeature(features, FeatureSlug.PAY_REPORTS) &&
          department?.accountType !== 'RGPD' &&
          isCountry(department!, ['FR']) &&
          !isTrial(department!) && (
            <Menu.Item key="pay-france">
              <NavLink activeClassName="is-active" to="/app/reports/pay-france" className="menu_reports_pay-france">
                {t('PAY_FRANCE.TITLE')}
              </NavLink>
            </Menu.Item>
          )}
        {department?.accountType !== 'RGPD' && access?.reports && hasFeature(features, FeatureSlug.ACTIVITY_REPORTS) && (
          <Menu.Item key="activity-reports">
            <NavLink
              activeClassName="is-active"
              to="/app/reports/activity-reports"
              className="menu_reports_activity-reports"
            >
              {t('REPORTS.ACTIVITY_REPORT.TITLE')}
            </NavLink>
          </Menu.Item>
        )}
        {department?.accountType !== 'RGPD' && access?.reports && hasFeature(features, FeatureSlug.ACTIVITY_REPORTS) && (
          <Menu.Item key="category-report">
            <NavLink
              activeClassName="is-active"
              to="/app/reports/category-report"
              className="menu_reports_category-report"
            >
              {t('REPORTS.CATEGORY_REPORT.TITLE')}
              <NewBadge />
            </NavLink>
          </Menu.Item>
        )}
        {department?.accountType !== 'RGPD' &&
          !isCountry(department!, ['FR']) &&
          access?.reports &&
          !isTrial(department!) &&
          hasFeature(features, FeatureSlug.LEAVE_REPORTS) && (
            <Menu.Item key="leave-reports">
              <NavLink
                activeClassName="is-active"
                to="/app/reports/leave-reports"
                className="menu_reports_leave-reports"
              >
                {t('REPORTS.LEAVE_REPORTS.TITLE')}
              </NavLink>
            </Menu.Item>
          )}
        {/* Les fiches de prestations et leur export vivent aussi dans l'onglet Paie,
            dans le parcours du mois et le nouveau design. Ces deux entrees restent le
            chemin que les clients connaissent : meme ecran, meme donnees. */}
        {department?.accountType !== 'RGPD' &&
          department?.accountType !== 'FREE-TRIAL' &&
          access?.timesheets &&
          hasFeature(features, FeatureSlug.TIMESHEETS_REPORTS, true) && (
            <Menu.Item key="hr-sheets">
              <NavLink activeClassName="is-active" to="/app/reports/hr-sheets" className="menu_reports_hr-sheets">
                {t('REPORTS.HR_TIMESHEETS.TITLE')}
              </NavLink>
            </Menu.Item>
          )}
        {department?.accountType !== 'RGPD' &&
          department?.accountType !== 'FREE-TRIAL' &&
          access?.timesheets &&
          hasFeature(features, FeatureSlug.TIMESHEETS_REPORTS, true) && (
            <Menu.Item key="hr-sheet-exports">
              <NavLink
                activeClassName="is-active"
                to="/app/reports/hr-sheet-exports"
                className="menu_reports_hr-sheet-exports"
              >
                {t('REPORTS.EXPORT_HR_TIMESHEETS.TITLE')}
              </NavLink>
            </Menu.Item>
          )}
        {access?.reports && hasFeature(features, FeatureSlug.ATTENDENCE_SHEETS) && (
          <Menu.Item key="service-sheets">
            <NavLink
              activeClassName="is-active"
              to="/app/reports/service-sheets"
              className="menu_reports_service-sheets"
            >
              {t('REPORTS.SIGNUP_SHEETS.TITLE')}
            </NavLink>
          </Menu.Item>
        )}
        {department?.accountType !== 'RGPD' && access?.reports && hasFeature(features, FeatureSlug.AI_REPORTS) && (
          <Menu.Item key="ai-reports">
            <NavLink activeClassName="is-active" to="/app/reports/ai-reports" className="menu_reports_ai-reports">
              <span
                style={{
                  background: 'linear-gradient(90deg, #a259ff 0%, #f24e1e 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  fontWeight: 700,
                }}
              >
                Ops Copilot
              </span>
              <NewBadge end="2025-11-01" />
            </NavLink>
          </Menu.Item>
        )}
        {hasFeature(features, FeatureSlug.CHECKLIST) && (
          <Menu.Item key="checklist-audits">
            <NavLink
              activeClassName="is-active"
              to="/app/reports/checklist-audits"
              className="menu_reports_checklist-audits"
            >
              {t('settings.checklists.title')}
            </NavLink>
          </Menu.Item>
        )}
      </Menu.ItemGroup>
      {department?.accountType !== 'RGPD' &&
        isCountry(department!, ['FR']) &&
        access?.reports &&
        !isTrial(department!) && (
          <Menu.ItemGroup title={t('ANNUALIZATION.MENU_TITLE')}>
            <Menu.Item key="annualization-dashboard">
              <NavLink
                activeClassName="is-active"
                to="/app/reports/annualization/dashboard"
                className="menu_reports_annualization"
              >
                {t('ANNUALIZATION.NAV.DASHBOARD')}
              </NavLink>
            </Menu.Item>
            <Menu.Item key="annualization-closure">
              <NavLink
                activeClassName="is-active"
                to="/app/reports/annualization/config"
                className="menu_reports_annualization_closure"
              >
                {t('ANNUALIZATION.NAV.CLOSURE')}
              </NavLink>
            </Menu.Item>
            <Menu.Item key="annualization-alerts">
              <NavLink
                activeClassName="is-active"
                to="/app/reports/annualization/alerts"
                className="menu_reports_annualization_alerts"
              >
                {t('ANNUALIZATION.NAV.ALERTS')}
              </NavLink>
            </Menu.Item>
          </Menu.ItemGroup>
        )}
    </Menu>
  );
};

export default MenuReports;
