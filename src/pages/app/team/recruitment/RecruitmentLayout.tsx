import { useAppState } from '@/hooks/use-app-state';
import Icon from '@/components/icon/Icon';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import colors from '@/styles/colors';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { Badge } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';

type Props = {
  children?: React.ReactNode;
  className?: string;
};

type NavChild = { to: string; labelKey: string };
type NavItem = { key: string; to: string; labelKey: string; icon: IconProp; exact?: boolean; children?: NavChild[] };

// Deliberately short. Email templates, job templates, automation rules and
// scorecards stay reachable by URL but are out of the menu: the emails are
// fixed product content and the rest is machinery clients do not set up.
const SETTINGS_TABS: NavChild[] = [
  { to: '/settings/pipelines', labelKey: 'SETTINGS.NAV.PIPELINES' },
  { to: '/settings/form-builder', labelKey: 'SETTINGS.NAV.FORM_BUILDER' },
  { to: '/settings/careers-page', labelKey: 'SETTINGS.NAV.CAREERS_PAGE' },
  { to: '/settings/trial', labelKey: 'SETTINGS.NAV.TRIAL' },
];

const ITEMS: NavItem[] = [
  { key: 'dashboard', to: '', labelKey: 'SUBNAV.DASHBOARD', icon: ['fas', 'house'], exact: true },
  { key: 'pipeline', to: '/pipeline', labelKey: 'SUBNAV.PIPELINE', icon: ['fas', 'filter'] },
  { key: 'interviews', to: '/interviews', labelKey: 'SUBNAV.INTERVIEWS', icon: ['fas', 'comment'] },
  { key: 'candidates', to: '/candidates', labelKey: 'SUBNAV.CANDIDATES', icon: ['fas', 'users'] },
  { key: 'jobs', to: '/jobs', labelKey: 'SUBNAV.JOBS', icon: ['fas', 'table-list'] },
  { key: 'talent-pool', to: '/talent-pool', labelKey: 'SUBNAV.TALENT_POOL', icon: ['fas', 'star'] },
  { key: 'analytics', to: '/analytics', labelKey: 'SUBNAV.ANALYTICS', icon: ['fas', 'chart-simple'] },
  { key: 'settings', to: '/settings', labelKey: 'SUBNAV.SETTINGS', icon: ['fas', 'gear'], children: SETTINGS_TABS },
];

const RecruitmentLayout: React.FC<Props> = ({ children, className }) => {
  const { url } = useRouteMatch();
  const { pathname } = useLocation();
  const { t } = useTranslation('recruitment');
  const { badges } = useAppState();
  const newApplications = badges?.recruitment?.newApplications;

  return (
    <div className={className}>
      <div className="rail">
        <div className="rail-label">{t('MENU_ENTRY')}</div>
        {ITEMS.map((item) => {
          const expanded = !!item.children && pathname.startsWith(`${url}${item.to}`);
          return (
            <React.Fragment key={item.key}>
              <NavLink className="rail-link" exact={item.exact} to={`${url}${item.to}`}>
                <span className="rail-link-main">
                  <Icon icon={item.icon} />
                  {t(item.labelKey)}
                </span>
                {item.key === 'pipeline' && <Badge count={newApplications} />}
              </NavLink>
              {expanded && item.children && (
                <div className="rail-subnav">
                  {item.children.map((child) => (
                    <NavLink className="rail-sublink" key={child.to} to={`${url}${child.to}`}>
                      {t(child.labelKey)}
                    </NavLink>
                  ))}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
      <div className="content">{children}</div>
    </div>
  );
};

const RecruitmentLayoutStyled = styled(RecruitmentLayout)`
  display: flex;
  gap: 16px;
  min-height: calc(100vh - 50px - var(--v4-banner, 0px));
  padding: 16px;
  background: ${rc.canvas};

  .rail {
    width: 240px;
    flex-shrink: 0;
    align-self: flex-start;
    height: fit-content;
    background: ${rc.surface};
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    padding: 6px;
  }

  .rail-label {
    color: ${rc.textFaint};
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    font-weight: 600;
    padding: 10px 12px 8px;
  }

  /* Nav follows Smart Analytics, the app's established side-menu pattern:
     see pages/app/smart-analytics/components/SideMenu.tsx. */
  .rail-link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    margin-bottom: 2px;
    border-radius: 8px;
    color: rgba(0, 0, 0, 0.85);
    font-size: 14px;
    transition: background-color 0.2s ease, color 0.2s ease;

    .rail-link-main {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }

    svg {
      width: 15px;
      color: inherit;
    }

    &:hover:not(.active) {
      background: #f3f4f6;
      color: #374151;
    }

    &.active {
      color: #fff;
      background: linear-gradient(135deg, ${colors.green}, #00c464);
      box-shadow: 0 2px 8px rgba(0, 166, 81, 0.25);

      svg {
        color: #fff;
      }
    }
  }

  .rail-subnav {
    display: flex;
    flex-direction: column;
    margin: 2px 0 4px;
  }

  .rail-sublink {
    display: flex;
    align-items: center;
    height: 32px;
    padding: 0 12px 0 44px;
    margin-bottom: 1px;
    border-radius: 6px;
    font-size: 13px;
    color: #6b7280;
    transition: background-color 0.2s ease, color 0.2s ease;

    &:hover:not(.active) {
      background: #f3f4f6;
      color: #374151;
    }

    &.active {
      background: rgba(0, 166, 81, 0.08);
      color: ${colors.green};
      font-weight: 600;
    }
  }

  .content {
    flex: 1;
    min-width: 0;
    margin-top: 10px;
    overflow: auto;
  }

  /* Same 900px the app shell uses to swap its header for the small one, so
     the module folds at exactly the moment the chrome around it does.
     Everything below is scoped to this styled component: no other screen of
     the app can be reached from here.

     The side rail becomes a single row that scrolls sideways. Wrapping was
     the first idea and it cost three lines of a phone screen before the first
     figure of the dashboard; a strip that scrolls costs one, which is what a
     manager checking his pipeline between two services can spare. */
  @media (max-width: 900px) {
    flex-direction: column;
    gap: 12px;
    padding: 10px;

    .rail {
      width: auto;
      /* The desktop rule pins the rail to its content so it does not stretch
         down the page; in a column that same rule keeps it at chip width. */
      align-self: stretch;
      display: flex;
      flex-wrap: nowrap;
      overflow-x: auto;
      gap: 4px;
      padding: 6px;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .rail-label {
      display: none;
    }

    .rail-link {
      flex: 0 0 auto;
      margin-bottom: 0;
      padding: 8px 12px;
      font-size: 13px;
      white-space: nowrap;
    }

    /* The settings tabs stay in the same row, right after Configuration:
       they only exist while a settings page is open, and that is exactly
       where the strip is already scrolled to. */
    .rail-subnav {
      display: flex;
      flex-wrap: nowrap;
      gap: 4px;
      margin: 0;
      padding: 0 0 0 4px;
      border-left: 1px solid #e5e7eb;
    }

    .rail-sublink {
      flex: 0 0 auto;
      padding: 8px 10px;
      margin: 0;
      font-size: 12.5px;
      white-space: nowrap;
    }
  }
`;

export default RecruitmentLayoutStyled;
