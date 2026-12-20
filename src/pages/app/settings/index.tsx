import { useWindowSize } from '@/hooks/use-window-size';
import AppContext from '@/pages/app/context';
import { Button, Layout, message, Modal, Spin, Tooltip } from 'antd';
import Axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { Redirect, Route, Switch, useHistory, useLocation, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import Error404 from '../../../components/Error404';
import AuthContext from '../../../context';
import { default as Colors, default as colors } from '../../../styles/colors';
import { IDepartmentSettings } from '../../../types/department-settings.model';
import { IDepartment } from '../../../types/department.model';
import { ISettingsRoutes } from '../../../types/settings/routes.model';
import {
  handleError,
  hasFeature,
  hasGroup,
  hasPack,
  isAdmin,
  isAdminHrOrPlanner,
  isAdminOrHr,
  isClockingAccount,
  isCountry,
  isTrial,
} from '../../../utils';
import { store as manageStore } from '../hours/manage/redux/store';
import Menu from './components/Menu';

/** INFORMATIONS */
import ChangePassword from './information/change-password';
import Profile from './information/profile';

/** GENERAL */
import { useExternalTokens } from '@/pages/app/settings/general/external-tokens/hooks';
import { useMcpServers } from '@/pages/app/settings/general/mcp/hooks';
import CustomFields from './general/custom-fields';
import CustomReports from './general/custom-reports';
import DeactivatedUsers from './general/deactivated-users';
import ExternalTokens from './general/external-tokens';
import Mcp from './general/mcp';
import ShyftieSettings from './general/shyftie';
import GeneralRegistrationForms from './general/registration-forms';
import UserStatus from './general/user-status';

/** SCHEDULES */
import ScheduleAi from './schedule/ai';
import Breaks from './schedule/breaks';
import CustomRules from './schedule/custom-rules';
import ScheduleNotifications from './schedule/notifications';
import PdfSchedules from './schedule/pdf-schedules';
import PublicSchedules from './schedule/public-schedules';
import ScheduleTemplates from './schedule/schedule-templates';
import ScheduleSettings from './schedule/settings';
import ShiftSwapSettings from './schedule/shift-swap';
import Shortcuts from './schedule/shortcuts';
import ScheduleStaff from './schedule/staff';
import Tags from './schedule/tags';

/** SECTIONs */
import SectionsList from './sections/list';
import SectionSettings from './sections/settings';

/** SKILLS */
import SkillsList from './skills/list';

/** TASKS */
import TasksList from './tasks/list';

/** ATTRIBUTES */
import ArchivedAttributes from './attributes/archived';
import AttributesList from './attributes/list';
import PendingAttributes from './attributes/pending-attributes';

/** FREESHIFTS */
import FreeShiftsSettings from './freeshifts/settings';

/** HR */
import { hasPayrollTab, transmitsPayroll } from '@/pages/app/payroll/levels';
import HrAcerta from './hr/acerta';
import HrAttentia from './hr/attentia';
import HrEblox from './hr/eblox';
import HrBonusTemplates from './hr/bonus-templates';
import HrCompliance from './hr/compliance';
import HrDayoffs from './hr/dayoffs';
import HrDpae from './hr/dpae/index';
import HrRulesV2 from './hr/hr-rules-v2';
import HrMealSettings from './hr/meal-settings';
import HrPayroll from './hr/payroll';
import HrPayrollReports from './hr/payroll-reports';
import HrRup from './hr/rup';
import HrSettings from './hr/settings';
import HrSocSec from './hr/soc-sec';
import HrStaff from './hr/staff';
import HrUpdatePro from './hr/update-pro';

/** CLOCKINGS */
import ClockingCosts from './clocking/costs';
import ClockingPos from './clocking/pos';
import ClockingSettings from './clocking/settings';
import ClockingStaff from './clocking/staff';

/** DIMONA */
import DimonaSettings from './dimona/settings';

/** CONTRACTS */
import DocumentMobile from './documents/mobile';
import DocumentPos from './documents/pos';
import DocumentSettings from './documents/settings';

/** INSIGHTS */
import Balance from './insights/balance';
import DailyTurnover from './insights/daily-turnover';
import Reservations from './insights/reservations';
import InsightSettings from './insights/settings';
import { staffingUnits, useInsightSources } from './insights/sources';
import TurnoverTemplate from './insights/turnover-template';

/** INTEGRATIONS */
import LeavePolicyCard from '@/pages/app/reports/pay-france/settings/LeavePolicyCard';
import SilaeMappingCard from '@/pages/app/reports/pay-france/settings/SilaeMappingCard';
import IntegrationCategory from './integrations';
import { legacyCategoryTab } from './integrations/tabs';

/** BILLING */
import { setToken } from '@/actions';
import { FeatureGroup, FeatureSlug, PackSlug } from '@/types/feature-slugs.generated';
import axios from 'axios';
import NewBadge from '../components/NewBadge';
import AccountDetails from './billing/account-details';
import BillingDetails from './billing/billing-details';
import CreditNotes from './billing/credit-notes';
import Invoices from './billing/invoices';
import PaymentDetails from './billing/payment-details';
import CurrentPlanBox from './components/CurrentPlanBox';
import ModalTrialToPaid from './components/modal-trial-to-paid';
import BulkNotificationManager from './team/notifications/bulk/BulkNotificationManager';

/** CHECKLISTS */
import CheckLists from './schedule/checklists';

/** TEAM */
import UserSettings from '@/pages/app/settings/team/user-settings';

const { Sider, Content } = Layout;

export const turnoverUnitTranslation = {
  ca: 'SETTINGS.MENU.INSIGHTS.TURNOVER',
  table_reservations: 'SETTINGS.MENU.INSIGHTS.TABLES',
  number_of_events: 'SETTINGS.MENU.INSIGHTS.EVENTS',
};

interface Props {
  className?: string;
}

const Settings: React.FC<Props> = ({ className }) => {
  const { path, url } = useRouteMatch();
  const {
    state: { activeDepartment, features, hrPartners, featuresContext },
    dispatch: appContextDispatch,
  } = useContext(AppContext);
  const {
    state: { userDetails, impersonate },
    dispatch: authContextDispatch,
  } = useContext(AuthContext);

  const history = useHistory();
  const { pathname } = useLocation();
  const [currentSettings, setCurrentSettings] = useState<IDepartmentSettings | null>(null);
  // Performance menu: one entry per insight source (turnover, reservations, events)
  const { sources: insightSources } = useInsightSources(activeDepartment?.id);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { windowSize } = useWindowSize();
  const [activeAppName, setActiveAppName] = useState<string | null>(null);
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { tokens: externalTokens, loading: externalTokensLoading } = useExternalTokens();
  const mcpInstalled = hasFeature(features, FeatureSlug.MCP_CLAUDE) || hasFeature(features, FeatureSlug.MCP_OPENAI);
  const { servers: mcpServers, loading: mcpLoading } = useMcpServers(mcpInstalled);

  const isRefreshNeeded = (newSettings: IDepartmentSettings, currentSettings: IDepartmentSettings | null) => {
    return (
      newSettings.hr?.custom_hr_codes !== currentSettings?.hr?.custom_hr_codes ||
      newSettings.general?.dimona_shyft_clocking_correction !==
        currentSettings?.general?.dimona_shyft_clocking_correction ||
      newSettings.general?.counters_values !== currentSettings?.general?.counters_values ||
      newSettings.schedule?.swap_shift?.active !== currentSettings?.schedule?.swap_shift?.active ||
      newSettings?.general?.enable_section !== currentSettings?.general?.enable_section ||
      newSettings?.account?.clockin_account !== currentSettings?.account?.clockin_account ||
      newSettings?.user?.lang !== currentSettings?.user?.lang ||
      newSettings.general?.enable_availability !== currentSettings?.general?.enable_availability ||
      newSettings.schedule?.order_by_week !== currentSettings?.schedule?.order_by_week ||
      newSettings.schedule?.order_by_day !== currentSettings?.schedule?.order_by_day ||
      newSettings.schedule?.validate_shifts !== currentSettings?.schedule?.validate_shifts ||
      newSettings.schedule?.shyfts_market !== currentSettings?.schedule?.shyfts_market ||
      newSettings.subscribe?.subscribe_active !== currentSettings?.subscribe?.subscribe_active ||
      newSettings.insights?.productivity_clocking !== currentSettings?.insights?.productivity_clocking ||
      newSettings.general?.enable_clocking_costs !== currentSettings?.general?.enable_clocking_costs ||
      newSettings.schedule?.colored_shifts !== currentSettings?.schedule?.colored_shifts ||
      newSettings.schedule?.schedule_views !== currentSettings?.schedule?.schedule_views ||
      newSettings.general?.enable_clocking_costs !== currentSettings?.general?.enable_clocking_costs ||
      newSettings.general?.niss_flagging_enabled !== currentSettings?.general?.niss_flagging_enabled ||
      newSettings.general?.ranking_enabled !== currentSettings?.general?.ranking_enabled ||
      newSettings.schedule?.shift_tags_enabled !== currentSettings?.schedule?.shift_tags_enabled ||
      newSettings.dpae_settings?.urssaf_enabled !== currentSettings?.dpae_settings?.urssaf_enabled ||
      newSettings.general?.section_required_on_user_create !==
        currentSettings?.general?.section_required_on_user_create ||
      newSettings.schedule?.disable_service_view_duplicates !==
        currentSettings?.schedule?.disable_service_view_duplicates
    );
  };

  const refreshDepartments = () => {
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/departments`)
      .then((response) => {
        const departments = response.data.departments as IDepartment[];
        const department = departments?.find((x) => x.id === activeDepartment?.id);
        appContextDispatch({
          type: 'SET_DEPARTMENTS',
          payload: departments,
        });

        if (department) {
          appContextDispatch({
            type: 'SET_ACTIVE_DEPARTMENT',
            payload: department?.id,
          });
          authContextDispatch({
            type: 'SET_TRIAL_END_DATE',
            payload: department?.trialEndDate || null,
          });
          authContextDispatch({
            type: 'SET_BLOCKED',
            payload: department?.accountType === 'BLOCKED' ? true : false,
          });
        }
      })
      .catch((error) => {
        appContextDispatch({
          type: 'SET_DEPARTMENTS',
          payload: [],
        });
        handleError(error);
      });
  };

  const updateCurrentSettings = (settings: IDepartmentSettings): Promise<boolean> => {
    settings.insights = {
      ...currentSettings?.insights,
      ...settings.insights,
    };
    if (Array.isArray(settings.insights) && settings.insights.length == 0) {
      settings = { ...settings, insights: undefined };
    }
    return new Promise((resolve, reject) => {
      setIsLoading(true);
      Axios.patch(`${process.env.REACT_APP_API_URL}/v3/settings`, settings, {
        params: {
          departmentId: activeDepartment?.id,
        },
      })
        .then((response) => {
          const newSettings = response.data as IDepartmentSettings;

          if (isRefreshNeeded(newSettings, currentSettings)) {
            refreshDepartments();
          } else {
            setCurrentSettings(response.data);
          }
          resolve(true);
          setIsLoading(false);
        })
        .catch((error) => {
          handleError(error);
          reject();
          setIsLoading(false);
        });
    });
  };

  /** currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} */
  const routes: ISettingsRoutes = {
    information: {
      key: 'information',
      title: t('SETTINGS.MENU.INFORMATIONS.TITLE'),
      icon: 'icon-info-circled',
      visible: true,
      children: [
        {
          title: t('SETTINGS.MENU.INFORMATIONS.PROFILE'),
          route: 'profile',
          component: (
            <Profile currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          visible: true,
        },
        {
          title: t('SETTINGS.MENU.INFORMATIONS.CHANGE_PASSWORD'),
          route: 'change-password',
          component: <ChangePassword />,
          visible: true,
        },
      ],
    },
    general: {
      key: 'general',
      title: t('SETTINGS.MENU.GENERAL.TITLE'),
      icon: 'icon-cog-alt',
      visible: true,
      children: [
        {
          title: t('SETTINGS.MENU.GENERAL.USER_STATUS'),
          route: 'user-status',
          component: <UserStatus />,
          visible: true,
        },
        {
          title: t('SETTINGS.MENU.GENERAL.CUSTOM_FIELDS'),
          route: 'custom-fields',
          component: <CustomFields />,
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.MENU.GENERAL.DEACTIVATED_USERS'),
          route: 'deactivated-users',
          component: <DeactivatedUsers />,
          visible: true,
        },
        {
          title: t('SETTINGS.MENU.GENERAL.CUSTOM_REPORTS'),
          route: 'custom-reports',
          component: <CustomReports />,
          visible: hasFeature(features, FeatureSlug.CUSTOM_REPORTS),
        },
        {
          title: t('SETTINGS.MENU.GENERAL.REGISTRATION_FORM'),
          route: 'registration-forms',
          component: (
            <GeneralRegistrationForms
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.MENU.GENERAL.EXTERNAL_TOKENS'),
          route: 'external-tokens',
          component: <ExternalTokens />,
          visible: !externalTokensLoading && (externalTokens?.length ?? 0) > 0,
        },
        {
          title: t('SETTINGS.MENU.GENERAL.MCP'),
          route: 'mcp',
          component: <Mcp />,
          visible: mcpInstalled && !mcpLoading && (mcpServers?.length ?? 0) > 0,
        },
        {
          // the same settings as the new app's Paramètres › Intelligence artificielle (V4)
          title: t('settings.shyftie.menu'),
          route: 'shyftie',
          component: <ShyftieSettings />,
          visible: hasFeature(features, FeatureSlug.AI_SHYFTIE) && isAdminHrOrPlanner(activeDepartment!.role!),
        },
      ],
    },
    team: {
      key: 'team',
      title: t('settings.team.title'),
      icon: 'icon-user',
      visible: true,
      children: [
        {
          title: (
            <div className="flex items-center gap-10">
              <span>{t('settings.general.user-settings.title')}</span>
              <NewBadge end="2026-08-15" />
            </div>
          ),
          route: 'user-settings',
          component: <UserSettings />,
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: (
            <div className="flex items-center gap-10">
              <span>{t('settings.team.notifications.bulk.title')}</span>
            </div>
          ),
          route: 'bulk-notifications',
          component: <BulkNotificationManager />,
          visible: isAdminOrHr(activeDepartment!.role!),
        },
      ],
    },
    sections: {
      key: 'sections',
      title: t('SETTINGS.MENU.SECTIONS.TITLE'),
      icon: 'icon-sections',
      visible: hasFeature(features, FeatureSlug.SECTIONS),
      children: [
        {
          title: t('SETTINGS.MENU.SECTIONS.MANAGE_SECTIONS'),
          route: 'manage',
          component: <SectionsList />,
          visible: true,
        },
        {
          title: t('SETTINGS.MENU.SECTIONS.SETTINGS'),
          route: 'settings',
          component: (
            <SectionSettings
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: isAdmin(activeDepartment!.role!) && hasGroup(features, FeatureGroup.PLANNING),
        },
      ],
    },
    skills: {
      key: 'skills',
      title: t('SETTINGS.MENU.SKILLS.TITLE'),
      icon: 'icon-skills',
      visible: hasFeature(features, FeatureSlug.SKILLS),
      children: [
        {
          title: t('SETTINGS.MENU.SKILLS.MANAGE_SKILLS'),
          route: 'manage',
          component: <SkillsList />,
          visible: true,
        },
      ],
    },
    tasks: {
      key: 'tasks',
      title: t('SETTINGS.MENU.TASKS.TITLE'),
      icon: 'icon-tasks',
      visible: hasFeature(features, FeatureSlug.TASKS),
      children: [
        {
          title: t('SETTINGS.MENU.TASKS.MANAGE_TASKS'),
          route: 'manage',
          component: <TasksList />,
          visible: true,
        },
      ],
    },
    attributes: {
      key: 'attributes',
      title: t('SETTINGS.MENU.ATTRIBUTES.TITLE'),
      icon: 'icon-attributes',
      visible: hasFeature(features, FeatureSlug.ATTRIBUTES),
      children: [
        {
          title: t('SETTINGS.MENU.ATTRIBUTES.MANAGE_ATTRIBUTES'),
          route: 'manage',
          extra: ':id/:attributeId',
          component: <AttributesList />,
          visible: true,
        },
        {
          title: t('SETTINGS.MENU.ATTRIBUTES.PENDING_ATTRIBUTES'),
          route: 'pending-attributes',
          component: <PendingAttributes />,
          visible: true,
        },
        {
          title: (
            <div className="flex items-center gap-10">
              <span>{t('settings.attributes.archived.menu-title')}</span>
              <NewBadge end="2026-06-01" />
            </div>
          ),
          route: 'archived',
          extra: ':id',
          component: <ArchivedAttributes />,
          visible: true,
        },
      ],
    },
    schedule: {
      key: 'schedule',
      title: t('SETTINGS.MENU.SCHEDULE.TITLE'),
      icon: 'icon-calendar-alt',
      visible: hasGroup(features, FeatureGroup.PLANNING),
      hidden: !activeDepartment?.access?.shifts,
      children: [
        {
          title: t('SETTINGS.MENU.SCHEDULE.SCHEDULE_TEMPLATES'),
          route: 'schedule-templates',
          extra: ':templateId',
          component: <ScheduleTemplates />,
          visible: hasFeature(features, FeatureSlug.SCHEDULE_DUPLICATION),
        },
        {
          title: t('SETTINGS.MENU.SCHEDULE.SHORTCUTS'),
          route: 'shortcuts',
          component: <Shortcuts />,
          visible: true,
        },
        {
          title: t('SETTINGS.MENU.SCHEDULE.SHIFT_SWAP'),
          route: 'shift-swap',
          component: (
            <ShiftSwapSettings
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: hasFeature(features, FeatureSlug.SHIFT_SWAP) && isAdmin(activeDepartment!.role!),
        },
        {
          title: t('SETTINGS.MENU.SCHEDULE.BREAKS'),
          route: 'breaks',
          component: (
            <Breaks currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          visible: isAdmin(activeDepartment!.role!),
        },
        {
          title: (
            <div className="flex items-center gap-10">
              {t('settings.checklists.title')}
              <NewBadge end="2026-02-01" />
            </div>
          ),
          route: 'checklists',
          component: <CheckLists />,
          visible: hasFeature(features, FeatureSlug.CHECKLIST),
        },
        {
          title: t('SETTINGS.MENU.SCHEDULE.NOTIFICATIONS'),
          route: 'notifications',
          component: (
            <ScheduleNotifications
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: hasFeature(features, FeatureSlug.NOTIFICATIONS) && isAdmin(activeDepartment!.role!),
        },
        {
          title: t('SETTINGS.MENU.SCHEDULE.PDF_SCHEDULES'),
          route: 'pdf-schedules',
          component: <PdfSchedules />,
          visible: hasFeature(features, FeatureSlug.SCHEDULE_PRINT),
        },
        {
          title: t('SETTINGS.MENU.SCHEDULE.PUBLIC_SCHEDULES'),
          route: 'public-schedules',
          component: (
            <PublicSchedules
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: isAdmin(activeDepartment!.role!),
        },
        {
          title: 'Shyfter Staff',
          route: 'staff',
          component: (
            <ScheduleStaff
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: isAdmin(activeDepartment!.role!) && !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: (
            <div className="flex items-center gap-10">
              <span
                style={{
                  background: 'linear-gradient(90deg, #a259ff 0%, #f24e1e 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  fontWeight: 700,
                }}
              >
                {t('SETTINGS.MENU.SCHEDULE.AI')}
              </span>
              <NewBadge end="2026-01-01" />
            </div>
          ),
          route: 'ai',
          component: (
            <ScheduleAi currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          visible: hasFeature(features, FeatureSlug.AI_AUTO_PLANNING),
        },
        {
          title: t('general.tags'),
          route: 'tags',
          component: <Tags />,
          visible: activeDepartment?.scheduleParams?.shift_tags_enabled || false,
        },
        {
          title: t('custom-rules.menu-title'),
          route: 'custom-rules',
          component: (
            <CustomRules currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.MENU.SCHEDULE.SETTINGS'),
          route: 'settings',
          component: (
            <ScheduleSettings
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: isAdmin(activeDepartment!.role!),
        },
      ],
    },
    freeshifts: {
      key: 'freeshifts',
      title: t('SETTINGS.MENU.FREESHIFTS.TITLE'),
      icon: 'icon-freeshifts',
      visible: isAdmin(activeDepartment!.role!) && hasGroup(features, FeatureGroup.PLANNING),
      hidden: !isAdmin(activeDepartment!.role!) || !activeDepartment?.access?.shifts,
      children: [
        {
          title: t('SETTINGS.MENU.FREESHIFTS.SETTINGS'),
          route: 'settings',
          component: (
            <FreeShiftsSettings
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: true,
        },
      ],
    },
    clocking: {
      key: 'clocking',
      title: t('SETTINGS.MENU.CLOCKING.TITLE'),
      icon: 'icon-stopwatch',
      visible: hasFeature(features, FeatureSlug.CLOCKING),
      hidden: !activeDepartment?.access?.clockings,
      children: [
        {
          title: t('SETTINGS.MENU.CLOCKING.MANAGE_COSTS'),
          route: 'costs',
          component: <ClockingCosts />,
          visible: currentSettings?.general?.enable_clocking_costs || false,
        },
        {
          title: 'Shyfter POS',
          route: 'pos',
          component: (
            <ClockingPos currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          visible: hasFeature(features, FeatureSlug.CLOCKING_POS),
        },
        {
          title: 'Shyfter Staff',
          route: 'staff',
          component: (
            <ClockingStaff
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible:
            hasFeature(features, FeatureSlug.CLOCKING_MOBILE) &&
            isAdmin(activeDepartment!.role!) &&
            !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.MENU.CLOCKING.SETTINGS'),
          route: 'settings',
          component: (
            <ClockingSettings
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: isAdmin(activeDepartment!.role!),
        },
      ],
    },
    hr: {
      key: 'hr',
      title: t('SETTINGS.MENU.HR.TITLE'),
      icon: 'icon-hr',
      visible: isAdminOrHr(activeDepartment!.role!),
      hidden: !isAdminOrHr(activeDepartment!.role!),
      children: [
        {
          title: t('SETTINGS.MENU.HR.DAYOFFS'),
          route: 'dayoffs',
          component: <HrDayoffs />,
          visible: hasGroup(features, FeatureGroup.PLANNING),
        },
        {
          title: t('dpae.title'),
          route: 'dpae',
          component: (
            <HrDpae currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          visible: isCountry(activeDepartment!, ['FR']) && activeDepartment?.accountType !== 'RGPD',
        },
        {
          title: t('SETTINGS.MENU.HR.SOCSEC_CODES'),
          route: 'soc-sec',
          component: (
            <HrSocSec currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          // Not in France: a secrétariat social is the Belgian payroll partner, and a French
          // establishment names its own codes under Codes SILAE.
          visible: hrPartners.length > 0 && !isCountry(activeDepartment!, ['FR']),
        },
        {
          title: t('SETTINGS.MENU.HR.HR_RULES'),
          route: 'hr-rules',
          component: (
            <HrRulesV2 currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          // Not in France: these rules are keyed to the social secretariat codes of a Belgian
          // payroll partner, and a French establishment states its own in Rapports de paie.
          visible: hrPartners.length > 0 && !isCountry(activeDepartment!, ['FR']),
        },
        {
          title: t('SETTINGS.MENU.HR.COMPLIANCE'),
          route: 'compliance',
          component: <HrCompliance />,
          // Compliance is a Pro-pack feature on the new pricing. Legacy
          // accounts (newPricing=false, packs=[]) are grandfathered in so
          // they keep the feature they had before the pricing migration.
          // Not in France either: what it configures, Dimona and collective agreements, is
          // Belgian, and the French rules are checked by the payroll report's own alerts.
          visible:
            !isCountry(activeDepartment!, ['FR']) &&
            (!featuresContext?.newPricing || hasPack(featuresContext, PackSlug.PRO)),
        },
        {
          title: t('SETTINGS.MENU.HR.BONUS_TEMPLATES'),
          route: 'bonus-templates',
          component: <HrBonusTemplates />,
          visible: isCountry(activeDepartment!, ['FR']) && !isTrial(activeDepartment!),
        },
        {
          title: t('SETTINGS.MENU.HR.MEAL_SETTINGS'),
          route: 'meal-settings',
          component: <HrMealSettings />,
          visible: isCountry(activeDepartment!, ['FR']) && !isTrial(activeDepartment!),
        },
        {
          title: t('SETTINGS.MENU.HR.PAYROLL_REPORTS'),
          route: 'payroll-reports',
          component: (
            <HrPayrollReports
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible:
            hasFeature(features, FeatureSlug.PAY_REPORTS) &&
            isCountry(activeDepartment!, ['FR']) &&
            !isTrial(activeDepartment!),
        },
        {
          title: t('SETTINGS.MENU.HR.LEAVE_RULES'),
          route: 'leave-rules',
          component: <LeavePolicyCard />,
          visible:
            hasFeature(features, FeatureSlug.PAY_REPORTS) &&
            isCountry(activeDepartment!, ['FR']) &&
            !isTrial(activeDepartment!),
        },
        {
          title: t('SILAE.CODES_TITLE'),
          route: 'silae-codes',
          component: <SilaeMappingCard />,
          // Only when the SILAE integration is installed (its HR partner is active).
          visible:
            isCountry(activeDepartment!, ['FR']) &&
            !isTrial(activeDepartment!) &&
            hrPartners.some((p) => (p.name ?? '').toLowerCase() === 'silae'),
        },
        {
          title: 'Shyfter Staff',
          route: 'staff',
          component: (
            <HrStaff currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          visible:
            (!isTrial(activeDepartment!) || !isClockingAccount(features)) &&
            !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          // Reserve a qui repond de la paie de cette venue : ses reglages disent qui
          // peut la cloturer et la transmettre, un preparateur qui les ouvrirait se
          // donnerait le droit lui-meme, et l'API le refuse de toute facon.
          title: t('MENU.PAYROLL.TITLE'),
          route: 'payroll',
          component: <HrPayroll />,
          visible: hasPayrollTab(activeDepartment) && transmitsPayroll(activeDepartment),
        },
        {
          title: t('SETTINGS.MENU.HR.SETTINGS'),
          route: 'settings',
          component: (
            <HrSettings currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.MENU.HR.RUP'),
          route: 'rup',
          component: (
            <HrRup currentSettings={currentSettings || undefined} updateCurrentSettings={updateCurrentSettings} />
          ),
          visible: isCountry(activeDepartment!, ['FR']),
        },
        {
          title: 'Attentia',
          route: 'attentia',
          component: <HrAttentia />,
          visible: hasFeature(features, FeatureSlug.ATTENTIA_SYNC),
        },
        {
          title: 'Acerta',
          route: 'acerta',
          component: <HrAcerta />,
          visible: hasFeature(features, FeatureSlug.ACERTA_SYNC),
        },
        {
          title: 'eBlox',
          route: 'eblox',
          component: <HrEblox />,
          visible: hasFeature(features, FeatureSlug.EBLOX_SYNC),
        },
        {
          title: 'Update Pro',
          route: 'update-pro',
          component: <HrUpdatePro />,
          visible: hasFeature(features, FeatureSlug.UPDATE_PRO),
        },
      ],
    },
    dimona: {
      key: 'dimona',
      title: t('SETTINGS.MENU.DIMONA.TITLE'),
      icon: 'icon-onss-rsz',
      visible:
        isCountry(activeDepartment!, ['BE']) &&
        isAdmin(activeDepartment!.role!) &&
        hasFeature(features, FeatureSlug.DIMONA),
      hidden: !isAdmin(activeDepartment!.role!) || !activeDepartment?.access?.dimona,
      children: [
        {
          title: t('SETTINGS.MENU.DIMONA.SETTINGS'),
          route: 'settings',
          component: (
            <DimonaSettings
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: true,
        },
      ],
    },
    documents: {
      key: 'documents',
      title: t('general.documents'),
      icon: 'icon-doc-text-inv',
      visible: isAdmin(activeDepartment!.role!) && hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS),
      hidden: !isAdmin(activeDepartment!.role!) || !activeDepartment?.access?.documents,
      children: [
        {
          title: 'Shyfter POS',
          route: 'pos',
          component: <DocumentPos />,
          visible: true,
        },
        {
          title: 'Shyfter Mobile',
          route: 'mobile',
          component: <DocumentMobile />,
          visible: true,
        },
        {
          title: t('general.settings'),
          route: 'settings',
          component: <DocumentSettings />,
          visible: true,
        },
      ],
    },
    insights: {
      key: 'insights',
      title: t('SETTINGS.MENU.INSIGHTS.TITLE'),
      icon: 'icon-chart-bar',
      visible:
        hasFeature(features, FeatureSlug.PERFORMANCE) &&
        (isAdmin(activeDepartment!.role!) || (userDetails?.params?.access?.manage_productivity ?? false)),
      children: [
        {
          title: t('SETTINGS.MENU.INSIGHTS.GENERAL_SETTINGS'),
          route: 'settings',
          group: 'settings',
          component: (
            <InsightSettings
              scope="general"
              currentSettings={currentSettings || undefined}
              refreshDepartments={refreshDepartments}
            />
          ),
          visible: true,
        },
        {
          title: t('SETTINGS.MENU.INSIGHTS.TURNOVER_SETTINGS'),
          route: 'turnover-settings',
          group: 'settings',
          component: (
            <InsightSettings
              scope="turnover"
              currentSettings={currentSettings || undefined}
              refreshDepartments={refreshDepartments}
            />
          ),
          visible: !!insightSources?.turnover,
        },
        {
          title: t('SETTINGS.MENU.INSIGHTS.RESERVATION_SETTINGS'),
          route: 'reservation-settings',
          group: 'settings',
          component: (
            <InsightSettings
              scope="reservations"
              currentSettings={currentSettings || undefined}
              refreshDepartments={refreshDepartments}
            />
          ),
          visible: !!insightSources?.reservations,
        },
        {
          title: t(turnoverUnitTranslation.ca),
          route: 'daily-turnover',
          group: 'data',
          component: (
            <DailyTurnover
              insightType="ca"
              sectionEnabled={currentSettings?.general?.productivity_by_section_enabled || false}
              title={t(turnoverUnitTranslation.ca)}
            />
          ),
          visible: !!insightSources?.turnover,
        },
        {
          title: t(turnoverUnitTranslation.table_reservations),
          route: 'daily-reservations',
          group: 'data',
          // Covers of the reservation tool (analytics) and the daily grid
          component: <Reservations />,
          visible: !!insightSources?.reservations,
        },
        {
          title: t(turnoverUnitTranslation.number_of_events),
          route: 'daily-events',
          group: 'data',
          component: (
            <DailyTurnover
              insightType="number_of_events"
              sectionEnabled={false}
              title={t(turnoverUnitTranslation.number_of_events)}
            />
          ),
          visible: !!insightSources?.events,
        },
        {
          title: t('SETTINGS.MENU.INSIGHTS.BALANCE_TURNOVER'),
          route: 'balance',
          group: 'staffing',
          component: (
            <Balance
              insightTypes={staffingUnits(insightSources)}
              defaultInsightType={insightSources?.staffing_insight_type || 'ca'}
            />
          ),
          visible:
            staffingUnits(insightSources).length > 0 &&
            currentSettings?.general?.staff_quota_calculation_method !== 'manual' &&
            currentSettings?.general?.staff_quota_calculation_method !== 'disabled',
        },
        {
          title: t('SETTINGS.MENU.INSIGHTS.TURNOVER_TEMPLATES'),
          route: 'turnover-templates',
          group: 'staffing',
          component: (
            <TurnoverTemplate
              manualStaffCalculation={currentSettings?.general?.staff_quota_calculation_method === 'manual'}
              settings={{
                start_hour: currentSettings?.schedule?.start_hour || 0,
                end_hour: currentSettings?.schedule?.end_hour || 23,
                dynamic_hour: currentSettings?.schedule?.dynamic_hour || false,
              }}
              sectionEnabled={currentSettings?.general?.productivity_by_section_enabled || false}
            />
          ),
          // Hourly split of the turnover (or the manual quota): the covers mode
          // staffs from the covers booked each hour instead, so it has no use there.
          visible:
            staffingUnits(insightSources).length > 0 &&
            currentSettings?.general?.staff_quota_calculation_method !== 'disabled' &&
            !(
              currentSettings?.general?.staff_quota_calculation_method === 'insights_based' &&
              insightSources?.staffing_insight_type === 'table_reservations'
            ),
        },
      ],
    },
    integrations: {
      key: 'integrations',
      title: t('SETTINGS.MENU.INTEGRATIONS.TITLE'),
      icon: 'icon-link',
      visible: isAdmin(activeDepartment!.role!) && !hasPack(featuresContext, PackSlug.OUTSOURCE),
      children: [
        {
          title: t('SETTINGS.INTEGRATIONS.TABS.PAY.TITLE'),
          route: 'pay',
          component: <IntegrationCategory tab="pay" />,
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.INTEGRATIONS.TABS.DECLARATIONS.TITLE'),
          route: 'declarations',
          component: <IntegrationCategory tab="declarations" />,
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.INTEGRATIONS.TABS.POS.TITLE'),
          route: 'pos',
          component: <IntegrationCategory tab="pos" />,
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.INTEGRATIONS.TABS.MANAGEMENT.TITLE'),
          route: 'management',
          component: <IntegrationCategory tab="management" />,
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.INTEGRATIONS.TABS.STAFFING.TITLE'),
          route: 'staffing',
          component: <IntegrationCategory tab="staffing" />,
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.INTEGRATIONS.TABS.AI-API.TITLE'),
          route: 'ai-api',
          component: <IntegrationCategory tab="ai-api" />,
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.INTEGRATIONS.TABS.TRAINING.TITLE'),
          route: 'training',
          component: <IntegrationCategory tab="training" />,
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
      ],
    },
    billing: {
      key: 'billing',
      title: t('SETTINGS.MENU.BILLING.TITLE'),
      icon: 'icon-money',
      visible: isAdmin(activeDepartment!.role!) && activeDepartment?.partnerId !== 17,
      hidden: !isAdmin(activeDepartment!.role!) && activeDepartment?.partnerId !== 17,
      children: [
        {
          title: t('SETTINGS.MENU.BILLING.PAYMENT_DETAILS'),
          route: 'payment-details',
          component: (
            <PaymentDetails currentSettings={currentSettings || undefined} setCurrentSettings={setCurrentSettings} />
          ),
          visible: !hasPack(featuresContext, PackSlug.OUTSOURCE),
        },
        {
          title: t('SETTINGS.MENU.BILLING.BILLING_DETAILS'),
          route: 'billing-details',
          component: (
            <BillingDetails
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: true,
        },
        {
          title: t('SETTINGS.MENU.BILLING.ACCOUNT_DETAILS'),
          route: 'account-details',
          component: (
            <AccountDetails
              currentSettings={currentSettings || undefined}
              updateCurrentSettings={updateCurrentSettings}
            />
          ),
          visible: true,
        },
        {
          title: t('SETTINGS.MENU.BILLING.INVOICES'),
          route: 'invoices',
          component: <Invoices />,
          visible:
            activeDepartment && activeDepartment.accountType
              ? ['PAID', 'ONBOARDING', 'ONBOARDING FINISHED', 'RGPD'].includes(activeDepartment.accountType)
              : false,
        },
        {
          title: t('SETTINGS.MENU.BILLING.CREDIT_NOTES'),
          route: 'credit-notes',
          component: <CreditNotes />,
          visible:
            activeDepartment && activeDepartment.accountType
              ? ['PAID', 'ONBOARDING', 'ONBOARDING FINISHED', 'RGPD'].includes(activeDepartment.accountType)
              : false,
        },
      ],
    },
  };

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    appContextDispatch({
      type: 'SET_LOADING_SETTINGS',
      payload: true,
    });
    setCurrentSettings(null);
    if (activeDepartment) {
      const cancelTokenSource = Axios.CancelToken.source();
      Axios.get(`${process.env.REACT_APP_API_URL}/v3/settings`, {
        params: {
          departmentId: activeDepartment?.id,
        },
        cancelToken: cancelTokenSource.token,
      })
        .then((response) => {
          if (mounted) {
            setCurrentSettings(response.data);
            setIsLoading(false);
            appContextDispatch({
              type: 'SET_LOADING_SETTINGS',
              payload: false,
            });
          }
        })
        .catch((error) => {
          if (mounted) {
            setIsLoading(false);
            appContextDispatch({
              type: 'SET_LOADING_SETTINGS',
              payload: false,
            });
            message.error(t('SETTINGS.MESSAGE_LOADING_ERROR'));
          }
        });
      return () => {
        mounted = false;
        cancelTokenSource.cancel();
      };
    }
  }, [activeDepartment]);

  const orderedRoutes = Object.fromEntries(
    Object.entries(routes).sort(([keyA, valueA], [keyB, valueB]) => {
      return (valueB.visible ? 1 : 0) - (valueA.visible ? 1 : 0);
    }),
  );

  const onCloseAccount = () => {
    Modal.confirm({
      className: 'modal-danger',
      closable: true,
      maskClosable: true,
      width: 520,
      title: t('TRIAL.CLOSE_ACCOUNT.TITLE'),
      icon: null,
      content: (
        <p
          dangerouslySetInnerHTML={{
            __html: t('TRIAL.CLOSE_ACCOUNT.DESCRIPTION'),
          }}
        ></p>
      ),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('TRIAL.CLOSE_ACCOUNT.BUTTON'),
      onOk: () => {
        axios
          .post(
            `${process.env.REACT_APP_API_URL}/v3/trials/close-account`,
            {},
            {
              params: {
                departmentId: activeDepartment?.id,
              },
            },
          )
          .then(({ data }) => {
            const accessToken = localStorage.getItem('accessToken');
            if (impersonate && accessToken) {
              sessionStorage.removeItem('impersonateToken');
              history.push('/app');
              setToken(authContextDispatch, accessToken);
            } else {
              history.push('/app');
              localStorage.clear();
              manageStore.dispatch({
                type: 'RESET',
              });
              authContextDispatch({
                type: 'RESET',
              });
              appContextDispatch({
                type: 'RESET',
              });
            }
          })
          .catch((error) => {
            handleError(error);
          })
          .finally(() => {});
      },
    });
  };
  const onStartNow = () => {
    Modal.confirm({
      className: 'modal-success',
      closable: true,
      maskClosable: true,
      width: 520,
      title: t('GLOBAL.ARE_YOU_SURE?'),
      icon: null,
      content: t('TRIAL.START_NOW.TOOLTIP'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('TRIAL.START_NOW.BUTTON'),
      onOk: () => {
        axios
          .post(
            `${process.env.REACT_APP_API_URL}/v3/trials/start-now`,
            {},
            {
              params: {
                departmentId: activeDepartment?.id,
              },
            },
          )
          .then(({ data }) => {
            const url = new URL(window.location.href);
            url.searchParams.set('from', 'trial');
            window.location.href = url.toString();
          })
          .catch((error) => {
            handleError(error);
          })
          .finally(() => {});
      },
    });
  };

  const [modalTrialToPaidVisible, setModalTrialToPaidVisible] = useState(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    if (urlParams.get('from') === 'trial') {
      setModalTrialToPaidVisible(true);
    }
  }, [location.search]);

  return (
    <Layout className={className}>
      <Helmet>
        <title>{t('GLOBAL.SETTINGS')} - Shyfter</title>
      </Helmet>
      <Layout className="scrollbar-hidden" style={{ margin: '25px' }}>
        <Sider
          className="scrollbar-hidden"
          width={290}
          style={{
            display: windowSize.innerWidth > 900 ? 'flex' : 'none',
            flexDirection: 'column',
            height: '100%',
          }}
        >
          <div className="scrollbar-hidden" style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
            <Menu path={path} routes={orderedRoutes} />
          </div>
          <ModalTrialToPaid visible={modalTrialToPaidVisible} setVisible={setModalTrialToPaidVisible} />
          {!isTrial(activeDepartment!) && <CurrentPlanBox />}
          {isTrial(activeDepartment!) && (
            <div
              style={{
                backgroundColor: '#fff',
                flexShrink: 0,
                borderTopLeftRadius: 10,
                borderTopRightRadius: 10,
                width: 288,
                margin: '0 auto',
                marginTop: 10,
                padding: 15,
              }}
            >
              <Tooltip overlay={t('TRIAL.START_NOW.TOOLTIP')}>
                <Button
                  block
                  type="primary"
                  size="large"
                  style={{ borderRadius: 10, fontSize: 12 }}
                  onClick={onStartNow}
                >
                  {t('TRIAL.START_NOW.BUTTON')}
                </Button>
              </Tooltip>
              <Button
                block
                danger
                type="primary"
                size="large"
                style={{ marginTop: 10, borderRadius: 10, fontSize: 12 }}
                onClick={onCloseAccount}
              >
                {t('TRIAL.CLOSE_ACCOUNT.BUTTON')}
              </Button>
            </div>
          )}
        </Sider>
        <Content>
          <Spin spinning={isLoading}>
            <Switch>
              <Route exact path={path} render={() => <Redirect to={`${url}/information/profile`} />} />
              {/* The old integrations categories lead to the business tab of the feature they name, else the closest one. */}
              {(['productivity', 'data-sync'] as const).map((category) => (
                <Route
                  key={`legacy-${category}`}
                  path={`${path}/integrations/${category}`}
                  render={({ location }) => (
                    <Redirect
                      to={`${url}/integrations/${legacyCategoryTab(
                        category,
                        new URLSearchParams(location.search).get('app'),
                      )}${location.search}`}
                    />
                  )}
                />
              ))}
              {Object.values(orderedRoutes).map(({ children, element, visible, hidden }: any, index) => {
                const key = Object.keys(orderedRoutes)[index];
                if (element) {
                  return <Route key={key} path={`${path}/${key}`} children={element.component} />;
                }
                return children.map(({ route, component, extra, visible }: any) => {
                  if (!visible) return null;
                  return (
                    <Route
                      key={route}
                      path={`${path}/${key}${
                        children.length > 1
                          ? `/${route}/${
                              extra
                                ? `${extra
                                    .split('/')
                                    .map((element: string) => `${element}?`)
                                    .join('/')}`
                                : ''
                            }`
                          : ''
                      }`}
                      children={component}
                    />
                  );
                });
              })}
              <Route component={() => <Error404 />} />
            </Switch>
          </Spin>
        </Content>
      </Layout>
    </Layout>
  );
};

const SettingsStyled = styled(Settings)`
  position: relative;
  height: calc(100vh - 50px - var(--v4-banner, 0px));
  overflow: hidden;
  background: rgb(240, 245, 250);

  .alert {
    margin-bottom: 25px;
    border-radius: 10px;
    background-color: #f6ffed;
    border: none;
    padding: 25px;
    align-items: flex-start;
  }

  h2 {
    font-weight: bold;
    font-size: 22px;
  }

  > header {
    background: rgb(240, 245, 250);
    display: flex;
    align-items: center;
    height: 80px;
    border-bottom: 1px solid ${Colors.blueLight};

    h1 {
      margin: 0;
    }
  }

  .ant-layout-content {
    h3 {
      padding-top: 10px;
      color: ${colors.green};
      font-weight: bold;
      text-transform: uppercase;
      font-size: 13px;
      color: #00a651;
    }
  }

  > section {
    > aside {
      background: rgb(240, 245, 250);
      width: auto;
      .ant-layout-sider-children {
        display: flex;
        flex-direction: column;
        height: 100%;
        overflow: hidden;
      }
    }
    > main {
      background: rgb(240, 245, 250);
      padding: 0px 30px;
      min-height: 100%;
      overflow-y: auto;

      .ant-spin-nested-loading {
        max-width: 1024px;
      }

      .table-view {
        > header {
          padding: 10px 0 20px;
        }
        .ant-table-wrapper {
          border: 1px solid ${Colors.blueLight};
          border-radius: 4px;
        }
      }
    }
  }

  @media screen and (max-width: 900px) {
    overflow: scroll;
    .ant-layout-has-sider {
      flex-direction: column;

      .ant-layout-sider {
        flex: 0 !important;
      }

      .ant-layout-content {
        padding: 0;
        padding-top: 25px;
        width: auto;
        min-height: auto;
      }
    }
  }

  .ant-layout-side-children {
    &::-webkit-scrollbar {
      display: none;
    }
  }
`;

export default SettingsStyled;
