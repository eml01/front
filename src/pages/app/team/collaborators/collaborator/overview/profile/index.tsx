import { RandstadIcon, SdWorxIcon, TempoTeamIcon, UpdateProIcon } from '@/components/custom-icons';
import NewBadge from '@/pages/app/components/NewBadge';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IDepartment } from '@/types/department.model';
import { isSubTabHidden } from '@/utils/managedProfileRestrictions';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IUser } from '@/types/user.model';
import { getInterimProvider, hasFeature, isAdminOrHr } from '@/utils';
import { Tabs } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import Hr from '../hr';
import Notifications from '../notifications';
import Parameters from '../parameters';
import ProfileTab from './ProfileTab';
import Acerta from './acerta';
import Attentia from './attentia';
import AbsoluteYou from './components/AbsoluteYou';
import BookingLogs from './components/BookingLogs';
import UpdatePro from './components/UpdatePro';
import EasyOnline from './easy-online';
import EasyPay from './easy-pay';
import Eblox from './eblox';
import RandstadTab from './components/RandstadTab';
import { useProfile } from './hooks/use-profile';
import TabScheduleModels from './schedule-models';

const { TabPane } = Tabs;

interface Props {
  className?: string;
  user?: IUser;
  department?: IDepartment;
  activeSubTab: string;
  setActiveSubTab: React.Dispatch<React.SetStateAction<string>>;
  setUser: (user: IUser) => void;
}

const Profile: React.FC<Props> = ({ className, user, department, activeSubTab, setActiveSubTab, setUser }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { features, featuresContext },
  } = useContext(AppContext);
  const history = useHistory();
  const [ayActivated, setAyActivated] = useState<boolean>(false);
  // Bumped whenever the HR form is saved, so the AbsoluteYOU tab silently
  // refetches and reflects the new status without a manual page refresh.
  const [ayReloadSignal, setAyReloadSignal] = useState<number>(0);

  const { profile, loadingProfile } = useProfile(user!.recordId!);

  const showHrTab =
    ['ADMIN', 'HR', 'PLANNING'].includes(department?.role || '') && !isSubTabHidden(user, 'contract_data');

  const showAbsoluteYou = !!(
    (hasFeature(features, FeatureSlug.ABSOLUTE_YOU) || department?.ay_core) &&
    (user?.ay_sync || ayActivated)
  );
  const showUpdatePro = !!(
    hasFeature(features, FeatureSlug.UPDATE_PRO) &&
    department?.up_core &&
    user?.update_pro_sync
  );
  const showInterim = !!profile?.data?.randstadTalentId;
  // A collaborator managed by AbsoluteYOU, Update Pro or Randstad/Tempo Team gets that partner's tab
  // instead of the Attentia one
  const hasPartnerTab = showAbsoluteYou || showUpdatePro || showInterim;
  const showAttentia = hasFeature(features, FeatureSlug.ATTENTIA_SYNC) && !hasPartnerTab;

  useEffect(() => {
    if (
      (activeSubTab == 'AY-CORE' && !(department?.ay_core && (user?.ay_sync || ayActivated))) ||
      (activeSubTab == 'UPDATE-PRO' && !(department?.up_core && user?.update_pro_sync)) ||
      (activeSubTab == 'ATTENTIA' && hasPartnerTab)
    ) {
      history.replace(`/app/team/collaborators/${user?.recordId}/profile/profile-details`);
      setActiveSubTab('PROFILE-DETAILS');
    } else {
      if (activeSubTab) {
        history.replace(`/app/team/collaborators/${user?.recordId}/profile/${activeSubTab.toLowerCase()}`);
      }
    }
    // The profile tells whether this is a Randstad/Tempo Team worker, and it loads after the user
  }, [user, profile]);

  useEffect(() => {
    if (activeSubTab == '') {
      history.replace(`/app/team/collaborators/${user?.recordId}/profile/profile-details`);
      setActiveSubTab('PROFILE-DETAILS');
    }
  }, [activeSubTab]);

  const onTabChange = (tab: string) => {
    setActiveSubTab(tab);
    history.replace(`/app/team/collaborators/${user?.recordId}/profile/${tab.toLowerCase()}`);
  };

  return (
    <div className={className}>
      <Tabs type="card" onChange={onTabChange} activeKey={activeSubTab == '' ? 'PROFILE-DETAILS' : activeSubTab}>
        <TabPane
          tab={
            <span>
              <i className="icon-user"></i> {t('USERS.PROFILE_DETAIL')}
            </span>
          }
          key="PROFILE-DETAILS"
        >
          <ProfileTab
            user={user}
            department={department}
            profile={profile}
            setUser={setUser}
            loadingProfile={loadingProfile}
            hasAttentiaTab={showAttentia}
          />
        </TabPane>
        <TabPane
          tab={
            <span>
              <i className="icon-settings"></i> {t('GLOBAL.SETTINGS')}
            </span>
          }
          key="SETTINGS"
          style={{ background: 'transparent', paddingTop: 0 }}
        >
          <Parameters user={user} setUser={setUser} department={department} setAyActivated={setAyActivated} />
        </TabPane>
        {showHrTab && (
          <TabPane
            tab={
              <span>
                <i className="icon-doc-text-inv"></i> {t('USERS.CONTRACTUAL_DATA')}
              </span>
            }
            key="HR"
          >
            <Hr
              user={user}
              department={department}
              isAbsoluteYou={!!(department?.ay_core && (user?.ay_sync || ayActivated))}
              onSaved={() => setAyReloadSignal((s) => s + 1)}
            />
          </TabPane>
        )}
        {showAbsoluteYou && (
          <TabPane
            tab={
              <span className="tab-title">
                <i className="icon-ay_icon"></i> AbsoluteYOU
              </span>
            }
            key="AY-CORE"
          >
            <AbsoluteYou user={user} reloadSignal={ayReloadSignal} />
          </TabPane>
        )}
        {showUpdatePro && (
          <TabPane
            tab={
              <span className="update-pro-wrapper">
                <UpdateProIcon width={'14px'} /> Update Pro
              </span>
            }
            key="UPDATE-PRO"
          >
            <UpdatePro userRecordId={user!.recordId} />
          </TabPane>
        )}
        {!!user?.managedAgencies?.length && (
          <TabPane
            tab={
              <span className="outsource-logs-tab">
                {user.managedAgencies
                  .filter((a) => !!a.logoUrl || !!a.logo)
                  .map((a) => (
                    <img
                      key={a.id}
                      src={(a.logoUrl || a.logo)!}
                      alt={a.label}
                      className={a.logoUrl ? 'agency-logo agency-logo--wide' : 'agency-logo'}
                    />
                  ))}
                {user.managedAgencies.length > 1
                  ? t('OUTSOURCE.LOGS.TAB_TITLE_PLURAL', 'Logs Agences')
                  : t('OUTSOURCE.LOGS.TAB_TITLE', 'Logs Agence')}
              </span>
            }
            key="OUTSOURCE-LOGS"
          >
            <BookingLogs user={user} />
          </TabPane>
        )}
        {hasFeature(features, FeatureSlug.SCHEDULE_MODELS) && !isSubTabHidden(user, 'schedule_templates') && (
          <TabPane
            tab={
              <span>
                <i className="icon-calendar-alt"></i> {t('GLOBAL.SCHEDULE_MODELS')}
              </span>
            }
            key="SCHEDULE-MODELS"
          >
            <TabScheduleModels user={user} department={department} activeSubTab={activeSubTab} />
          </TabPane>
        )}
        {user && showAttentia && (
          <TabPane
            tab={
              <span>
                {profile?.external?.exported ? (
                  <>
                    {profile.external.exportable ? (
                      <i className="icon-ok-circled" style={{ color: colors.green }} />
                    ) : (
                      <i className="icon-attention" style={{ color: colors.orange }} />
                    )}
                  </>
                ) : (
                  <i className="icon-delete" style={{ color: colors.red }} />
                )}{' '}
                Attentia
              </span>
            }
            key="ATTENTIA"
          >
            <Attentia user={user} />
          </TabPane>
        )}
        {user && hasFeature(features, FeatureSlug.ACERTA_SYNC) && (
          <TabPane
            tab={
              <span>
                {profile?.flags?.acerta ? (
                  <i className="icon-ok-circled" style={{ color: colors.green }} />
                ) : (
                  <i className="icon-delete" style={{ color: colors.red }} />
                )}{' '}
                Acerta
              </span>
            }
            key="ACERTA"
          >
            <Acerta user={user} />
          </TabPane>
        )}
        {/* Synced with a social secretariat through EasyOnline: its read-only tab replaces the Easy Pay one. */}
        {user && profile?.flags?.easyOnline && (
          <TabPane
            tab={
              <span>
                <i className="icon-ok-circled" style={{ color: colors.green }} /> {t('EASY_ONLINE.PROFILE.TAB')}
              </span>
            }
            key="EASY_ONLINE"
          >
            <EasyOnline user={user} onOpenProfileData={() => onTabChange('PROFILE-DETAILS')} />
          </TabPane>
        )}
        {user && !profile?.flags?.easyOnline && hasFeature(features, FeatureSlug.EASY_PAY_SYNC) && (
          <TabPane
            tab={
              <span>
                {profile?.flags?.easyPay ? (
                  <i className="icon-ok-circled" style={{ color: colors.green }} />
                ) : (
                  <i className="icon-delete" style={{ color: colors.red }} />
                )}{' '}
                Easy Pay
              </span>
            }
            key={'EASY_PAY'}
          >
            <EasyPay user={user} />
          </TabPane>
        )}
        {user && hasFeature(features, FeatureSlug.EBLOX_SYNC) && (
          <TabPane
            tab={
              <span className="eblox-tab-wrapper">
                <SdWorxIcon width={'14px'} height={'14px'} /> eBlox
              </span>
            }
            key="EBLOX"
          >
            {activeSubTab === 'EBLOX' && (
              <Eblox
                user={user}
                canOpenHr={showHrTab}
                canOpenSettings={isAdminOrHr(department?.role || '')}
                onOpenSubTab={onTabChange}
              />
            )}
          </TabPane>
        )}
        {user && hasFeature(features, FeatureSlug.NOTIFICATIONS) && !isSubTabHidden(user, 'notifications') && (
          <TabPane
            tab={
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <NewBadge end="2026-01-01" />
                <i className="icon-bell-alt"></i>
                {t('GLOBAL.NOTIFICATIONS')}
              </div>
            }
            key="NOTIFICATIONS"
            style={{ background: 'transparent', paddingTop: 0 }}
          >
            <Notifications user={user} />
          </TabPane>
        )}
        {showInterim && (
          <TabPane
            tab={
              <span className="interim-tab-wrapper">
                {getInterimProvider(features) === 'randstad' ? (
                  <><RandstadIcon width="14" height="14" /> Randstad</>
                ) : (
                  <><TempoTeamIcon width="14" height="14" /> Tempo Team</>
                )}
              </span>
            }
            key="RANDSTAD"
          >
            <RandstadTab profile={profile} />
          </TabPane>
        )}
      </Tabs>
    </div>
  );
};

export default styled(Profile)`
  .icon-ay_icon,
  .tab-title {
    color: ${colors.ayBrand};
  }

  .update-pro-wrapper,
  .interim-tab-wrapper,
  .eblox-tab-wrapper {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .outsource-logs-tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;

    .agency-logo {
      width: 18px;
      height: 18px;
      &.agency-logo--wide {
        width: auto;
        max-width: 108px;
        object-fit: contain;
      }
      object-fit: contain;
      border-radius: 3px;
    }
  }
`;
