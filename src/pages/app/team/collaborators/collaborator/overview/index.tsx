import { useWindowSize } from '@/hooks/use-window-size';
import { isTabHidden, landingSubTab, landingTab } from '@/utils/managedProfileRestrictions';
import { track } from '@/lib/posthog';
import NewBadge from '@/pages/app/components/NewBadge';
import AppContext from '@/pages/app/context';
import DimonaStatement from '@/pages/app/documents/dimona/statement';
import colors from '@/styles/colors';
import { IDepartment } from '@/types/department.model';
import { FeatureGroup, FeatureSlug } from '@/types/feature-slugs.generated';
import { IField } from '@/types/field.model';
import { IUser } from '@/types/user.model';
import { handleError, hasFeature, hasGroup, isClockingAccount } from '@/utils';
import { Button, Layout, Tabs, notification } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import TabSelector from '../components/TabSelector';
import UserSelector from '../components/UserSelector';
import UserList from './UserList';
import Activity from './activity';
import Counters from './counters';
import Dashboard from './dashboard';
import ShyfterDrive from './drive';
import Notes from './notes';
import Profile from './profile';
import Reports from './reports';

const { Content } = Layout;
const { TabPane } = Tabs;

interface Props {
  className?: string;
  department?: IDepartment;
  user?: IUser;
  fields?: IField[];
  setUser: (user: IUser) => void;
}

const CollaboratorOverview: React.FC<Props> = ({ className, user, department, setUser }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [activeTab, setActiveTab] = useState<string>('');
  const [activeSubTab, setActiveSubTab] = useState<string>('');
  const [loadingCounters, setLoadingCounters] = useState<boolean>(false);
  const [dashboardKey, setDashboardKey] = useState<number>(0);
  const locationRef = useLocation<any>();
  const departmentId = department?.id;
  const history = useHistory();
  const newUser = history.location.search === '?newUser=true';
  const { windowSize } = useWindowSize();
  const {
    state: { features, featuresContext },
  } = useContext(AppContext);

  /**
   * L'onglet Compteurs.
   *
   * Il suivait le seul reglage de l'etablissement, donc il s'affichait pour tout
   * le monde ou pour personne. Il suit maintenant aussi la fiche : "on compte les
   * heures supplementaires pour cette personne" (Reglages > Informations
   * complementaires). Absent veut dire oui, pour ne rien fermer sur une reponse
   * plus ancienne que le reglage.
   */
  const countersVisible =
    (!!department?.access?.reports && !!department?.params?.payReport) ||
    (!!department?.params?.extrahoursEnabled && user?.count_extra_hours !== false);

  useEffect(() => {
    const path_elements = history.location.pathname.split('/');
    let tab = path_elements[path_elements.length - 2];
    let sub_tab = path_elements[path_elements.length - 1];

    if (!Number.isNaN(Number(tab))) {
      tab = sub_tab;
      sub_tab = '';
    }

    // A collaborator managed by a partner agency lands on the tab the agency
    // pinned: the requested one may simply not exist for them.
    if (isTabHidden(user, tab)) {
      const fallbackSubTab = landingSubTab(user);
      setActiveTab(landingTab(user));
      setActiveSubTab(fallbackSubTab ? fallbackSubTab.toUpperCase() : '');
      history.replace(
        `/app/team/collaborators/${user?.recordId}/${landingTab(user).toLowerCase()}${
          fallbackSubTab ? `/${fallbackSubTab}` : ''
        }`,
      );
      return;
    }

    setActiveTab((prev) => {
      return !prev ? tab.toUpperCase() : prev.toUpperCase();
    });

    setActiveSubTab((prev) => {
      return !prev ? sub_tab.toUpperCase() : prev.toUpperCase();
    });
  }, [history, user]);

  // The desktop tabs go through history.replace, but the mobile TabSelector only moves React
  // state, so an explicit event is the only way to see both. Technical values on purpose: the
  // interface is translated in four languages, the labels are not an analysis key.
  //
  // Deferred by a tick: opening a tab lands on the tab first, then the app redirects to its default
  // sub-tab, so the state settles in two steps. Firing on both counted every tab view twice, once
  // with an empty sub_tab. The cleanup cancels the pending send, only the settled pair goes out.
  useEffect(() => {
    if (!activeTab) {
      return;
    }

    const timeout = setTimeout(() => {
      track('collaborator_tab_viewed', { tab: activeTab, sub_tab: activeSubTab || null });
    }, 400);

    return () => clearTimeout(timeout);
  }, [activeTab, activeSubTab]);

  const onTabChange = (tab: string) => {
    setActiveTab(tab);
    setActiveSubTab('');
    history.replace(`/app/team/collaborators/${user?.recordId}/${tab.toLowerCase()}`);
  };

  const onBackClick = () => {
    history.goBack();
  };

  const onUpdateCounters = () => {
    setLoadingCounters(true);
    // Synchronous rebuild: this endpoint clears pending jobs and runs counters:populate-v2 inline,
    // so the response only resolves once the totals are up to date.
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/counters/populate`,
        {},
        {
          params: {
            departmentId: department?.id,
          },
        },
      )
      .then(() => {
        // Remount the dashboard so the refreshed counters are fetched and displayed immediately.
        setDashboardKey((prev) => prev + 1);
        notification.open({
          message: t('USERS.USER.COUNTERS_UPDATED_NOTIFICATION'),
          type: 'success',
        });
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingCounters(false);
      });
  };

  return (
    <Layout className={className}>
      <UserList user={user || undefined} currentTab={activeTab !== '' ? activeTab.toLowerCase() : 'DASHBOARD'} />
      {windowSize.innerWidth <= 900 && <UserSelector user={user} />}
      <TabSelector
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        countersVisible={countersVisible}
      />
      {windowSize.innerWidth <= 900 && user && (
        <div className="small-content">
          {hasGroup(features, FeatureGroup.PLANNING) && activeTab === 'DASHBOARD' && (
            <div className="tab-container">
              <Dashboard key={dashboardKey} user={user} departmentId={departmentId} />
            </div>
          )}
          {activeTab === 'PROFILE' && (
            <div className="tab-container">
              <Profile
                user={user}
                department={department}
                activeSubTab={activeSubTab}
                setActiveSubTab={setActiveSubTab}
                setUser={setUser}
              />
            </div>
          )}
          {activeTab === 'ACTIVITY' && (
            <div className="tab-container">
              <Activity
                user={user}
                department={department}
                activeSubTab={activeSubTab}
                setActiveSubTab={setActiveSubTab}
              />
            </div>
          )}
          {countersVisible && activeTab === 'COUNTERS' && (
              <div className="tab-container">
                <Counters
                  user={user}
                  department={department}
                  activeSubTab={activeSubTab}
                  setActiveSubTab={setActiveSubTab}
                />
              </div>
            )}
          {hasGroup(features, FeatureGroup.REPORTS) &&
            (department?.access?.reports || department?.access?.timesheets) &&
            activeTab === 'REPORTS' &&
            !isClockingAccount(features) &&
            !isTabHidden(user, 'REPORTS') && (
              <div className="tab-container">
                <Reports
                  user={user}
                  department={department}
                  activeSubTab={activeSubTab}
                  setActiveSubTab={setActiveSubTab}
                />
              </div>
            )}
          {(hasFeature(features, FeatureSlug.SHYFTER_DRIVE) || hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS)) &&
            !isTabHidden(user, 'SHYFTER_DRIVE') &&
            activeTab === 'SHYFTER_DRIVE' && (
              <div className="tab-container">
                <ShyfterDrive
                  user={user}
                  department={department}
                  activeSubTab={activeSubTab}
                  setActiveSubTab={setActiveSubTab}
                />
              </div>
            )}
          {hasFeature(features, FeatureSlug.DIMONA) && activeTab === 'DIMONA' && (
            <div className="tab-container">
              <DimonaStatement user={user} />
            </div>
          )}
          {activeTab === 'NOTES' && (
            <div className="tab-container">
              <Notes user={user} departmentId={departmentId} />
            </div>
          )}
        </div>
      )}
      <Content>
        {user && (
          <Tabs
            activeKey={activeTab}
            size="small"
            style={{ fontSize: 16 }}
            tabBarStyle={{ margin: 10 }}
            onChange={onTabChange}
            tabBarExtraContent={
              <>
                {activeTab === 'DASHBOARD' && (
                  <Button
                    type="primary"
                    style={{
                      flex: 1,
                      backgroundColor: colors.blueLightPastel,
                      borderColor: colors.blueLightPastel,
                      marginRight: 10,
                    }}
                    onClick={onUpdateCounters}
                    loading={loadingCounters}
                  >
                    {!loadingCounters && <i className="icon-arrows-cw"></i>}
                    {t('USERS.USER.UPDATE_COUNTERS')}
                  </Button>
                )}
              </>
            }
            className="tabs"
          >
            {hasGroup(features, FeatureGroup.PLANNING) && !isTabHidden(user, 'DASHBOARD') && (
              <TabPane disabled={user?.pending} tab={t('DASHBOARD.TITLE')} key="DASHBOARD">
                {activeTab == 'DASHBOARD' && <Dashboard key={dashboardKey} user={user} departmentId={departmentId} />}
              </TabPane>
            )}
            <TabPane tab={t('USERS.PROFILE')} key="PROFILE">
              {activeTab == 'PROFILE' && (
                <Profile
                  user={user}
                  department={department}
                  activeSubTab={activeSubTab}
                  setActiveSubTab={setActiveSubTab}
                  setUser={setUser}
                />
              )}
            </TabPane>
            {!isTabHidden(user, 'ACTIVITY') && (
            <TabPane disabled={user.pending} tab={t('GLOBAL.ACTIVITY')} key="ACTIVITY">
              {activeTab == 'ACTIVITY' && (
                <Activity
                  user={user}
                  department={department}
                  activeSubTab={activeSubTab}
                  setActiveSubTab={setActiveSubTab}
                />
              )}
            </TabPane>
            )}
            {countersVisible && (
              <TabPane tab={t('GLOBAL.COUNTERS')} key="COUNTERS">
                {activeTab == 'COUNTERS' && (
                  <Counters
                    user={user}
                    department={department}
                    activeSubTab={activeSubTab}
                    setActiveSubTab={setActiveSubTab}
                  />
                )}
              </TabPane>
            )}
            {hasGroup(features, FeatureGroup.REPORTS) &&
              (department?.access?.reports || department?.access?.timesheets) &&
              !isClockingAccount(features) &&
              !isTabHidden(user, 'REPORTS') && (
                <TabPane disabled={user.pending} tab={t('MENU.REPORTS.TITLE')} key="REPORTS">
                  {activeTab == 'REPORTS' && (
                    <Reports
                      user={user}
                      department={department}
                      activeSubTab={activeSubTab}
                      setActiveSubTab={setActiveSubTab}
                    />
                  )}
                </TabPane>
              )}
            {(hasFeature(features, FeatureSlug.SHYFTER_DRIVE) ||
              hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS)) &&
              department?.access?.documents &&
              !isTabHidden(user, 'SHYFTER_DRIVE') && (
                <TabPane
                  disabled={user.pending}
                  tab={
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <NewBadge end="2025-12-31" />
                      <span>Shyfter Drive</span>
                    </div>
                  }
                  key="DRIVE"
                >
                  {activeTab == 'DRIVE' && (
                    <ShyfterDrive
                      user={user}
                      department={department}
                      activeSubTab={activeSubTab}
                      setActiveSubTab={setActiveSubTab}
                    />
                  )}
                </TabPane>
              )}
            {hasFeature(features, FeatureSlug.DIMONA) && (
              <TabPane disabled={user.pending} tab="Dimona" key="DIMONA">
                {activeTab == 'DIMONA' && <DimonaStatement user={user} />}
              </TabPane>
            )}
            <TabPane disabled={user?.pending} tab={t('GLOBAL.NOTES')} key="NOTES">
              {activeTab == 'NOTES' && <Notes user={user} departmentId={departmentId} />}
            </TabPane>
          </Tabs>
        )}
      </Content>
    </Layout>
  );
};

const CollaboratorOverviewStyled = styled(CollaboratorOverview)`
  background: #f7f8fb;
  height: calc(100vh - 50px - var(--v4-banner, 0px));
  position: relative;

  .small-content {
    display: none;
  }

  > * {
    max-height: 100%;
    overflow: auto;
    &.ant-layout-content {
      padding: 10px 20px 20px;
    }
    &.ant-layout-sider {
      background: #fff;
      box-shadow: 0px 2px 2px rgba(0, 0, 0, 0.1);
      &.right {
        padding: 0;
      }

      @media screen and (max-width: 900px) {
        display: none;
      }
    }
  }

  .ant-layout-content {
    .ant-tabs-tab-btn {
      font-size: 16px;
    }
    .ant-tabs-content {
      .ant-tabs-tab-btn {
        font-size: 12px;
      }
      h4 {
        font-weight: bold;
        margin-bottom: 20px;
        font-size: 16px;
        margin-top: 10px;
        color: #00a651;
      }

      .ant-checkbox-wrapper {
        min-height: 25px;
      }

      .ant-tabs-nav-list > .ant-tabs-tab {
        border-radius: 3px 3px 0 0;
        border: none;
        background: transparent;
        padding: 10px 40px;
        &.ant-tabs-tab-active {
          background: white;
          box-shadow: 0px 2px 2px rgba(0, 0, 0, 0.1);
        }
      }

      .ant-tabs-card .ant-tabs-content {
        margin-top: -16px;
        border-radius: 0px 0px 3px 3px;
      }

      .ant-tabs-card .ant-tabs-content > .ant-tabs-tabpane {
        padding: 20px;
        background: #fff;
      }

      .ant-tabs-card > .ant-tabs-nav::before {
        display: none;
      }
    }
  }

  @media screen and (max-width: 900px) {
    flex-direction: column !important;
    height: 100%;

    > * {
      overflow: initial !important;
    }

    .ant-layout-content {
      width: auto !important;
    }

    .tabs {
      display: none;
    }

    .small-content {
      display: block;
      margin: 25px;
      padding: 25px;
      background-color: #fff;
    }

    h4 {
      font-weight: bold;
      margin-bottom: 20px;
      font-size: 16px;
      margin-top: 10px;
      color: #00a651;
    }
  }
`;

export default CollaboratorOverviewStyled;
