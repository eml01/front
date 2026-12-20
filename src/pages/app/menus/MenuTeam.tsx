import { showsPendingCollaborators } from '@/lib/pendingCollaborators';
import Icon from '@/components/icon/Icon';
import AuthContext from '@/context';
import { useRecruitmentEnabled } from '@/hooks/use-recruitment-enabled';
import colors from '@/styles/colors';
import AppContext from '@/pages/app/context';
import { IDepartment } from '@/types/department.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IHeaderBadges } from '@/types/header-badges.model';
import { IResource } from '@/types/resource.model';
import { hasFeature, isCountry } from '@/utils';
import { Badge, Menu } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
interface Props {
  resources?: IResource[];
  department?: IDepartment;
  teamBadges: IHeaderBadges['team'];
  usersBadges: IHeaderBadges['users'];
  recruitmentBadges: IHeaderBadges['recruitment'];
  totalUnreadCount: number;
}

const MenuTeam: React.FC<Props> = (props) => {
  const { resources, department, teamBadges, usersBadges, recruitmentBadges, totalUnreadCount, ...otherProps } = props;
  const { t } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { features },
  } = useContext(AppContext);
  const {
    state: { userDetails },
  } = useContext(AuthContext);
  const recruitmentEnabled = useRecruitmentEnabled();

  return (
    <Menu getPopupContainer={(trigger) => trigger} {...otherProps}>
      <Menu.ItemGroup title={t('MENU.TEAM.STAFF_LIST')}>
        <Menu.Item key="collaborators">
          <NavLink activeClassName="is-active" to="/app/team/collaborators" className="menu_team_collaborators">
            {t('GLOBAL.USERS')}
          </NavLink>
        </Menu.Item>
        {showsPendingCollaborators(department, { users: usersBadges }) && (
          <Menu.Item key="pending-collaborators">
            <NavLink
              activeClassName="is-active"
              to="/app/team/pending-collaborators"
              className="menu_team_pending-collaborators"
            >
              {t('USERS.USER_VALIDATION.TITLE')} <Badge count={usersBadges?.pending} />
            </NavLink>
          </Menu.Item>
        )}
        <Menu.Item key="pending-registrations">
          <NavLink
            activeClassName="is-active"
            to="/app/team/pending-registrations"
            className="menu_team_collaborators_pending-registrations"
          >
            {t('USERS.PENDING_REGISTRATIONS.TITLE')} <Badge count={usersBadges?.registrations} />
          </NavLink>
        </Menu.Item>
        {isCountry(department!, ['FR']) && (
          <Menu.Item key="rup-history">
            <NavLink activeClassName="is-active" to="/app/team/rup-history" className="menu_team_rup_history">
              {t('USERS.RUP.HISTORY_TITLE')}
            </NavLink>
          </Menu.Item>
        )}
        {hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) &&
          department?.access?.documents &&
          userDetails?.params?.params?.payslips_access && (
            <Menu.Item key="payslips">
              <NavLink activeClassName="is-active" to="/app/team/payslips" className="menu_team_payslips">
                {t('PAYSLIPS.TITLE')}
              </NavLink>
            </Menu.Item>
          )}
      </Menu.ItemGroup>
      {department?.accountType !== 'FREE-TRIAL' && (
        <Menu.ItemGroup title={t('MENU.SCHEDULE.ALERTS_AND_MESSAGING.TITLE')}>
          {department?.params?.shyfter_talk !== false && (
            <Menu.Item key="shyfter-talk">
              <NavLink activeClassName="is-active" to="/app/conversations" className="menu_conversations">
                Shyfter Talk
                <Badge count={totalUnreadCount} />
              </NavLink>
            </Menu.Item>
          )}
          <Menu.Item key="messages">
            <NavLink activeClassName="is-active" to="/app/hours/messages" className="menu_hours_messages">
              {t('GLOBAL.MESSAGES')}
            </NavLink>
          </Menu.Item>
          {!!hasFeature(features, FeatureSlug.NOTIFICATIONS) && (
            <Menu.Item key="shift-notifications">
              <NavLink
                activeClassName="is-active"
                to="/app/hours/shift-notifications"
                className="menu_hours_notifications"
              >
                {t('FREE_SHIFT_NOTIFICATIONS.TITLE')}
              </NavLink>
            </Menu.Item>
          )}
        </Menu.ItemGroup>
      )}
      {/* Shown to every account: without the module the page is the PRO upsell. */}
      <Menu.ItemGroup title={t('recruitment:MENU_ENTRY')}>
        <Menu.Item key="recruitment">
          <NavLink activeClassName="is-active" to="/app/team/recruitment" className="menu_team_recruitment">
            {t('recruitment:MENU_ENTRY')}{' '}
            {!recruitmentEnabled && (
              <Icon icon={['fas', 'lock']} style={{ marginLeft: 6, color: colors.grey }} />
            )}
          </NavLink>
        </Menu.Item>
      </Menu.ItemGroup>
    </Menu>
  );
};

export default MenuTeam;
