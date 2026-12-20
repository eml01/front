import AppContext from '@/pages/app/context';
import { FeaturesContext } from '@/types/features-context.model';
import { IFeature } from '@/types/features.model';
import { handleError } from '@/utils';
import { Spin } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import ModalUpgradePlan from '../components/ModalUpgradePlan';
import IntegrationCard from './IntegrationCard';
import IntegrationDetailModal from './IntegrationDetailModal';
import {
  BillingPlansData,
  InstallResponse,
  fetchAllFeatures,
  fetchBillingPlans,
  fetchFeature,
  fetchInstalledFeatures,
  installFeature,
  updateFeature,
  uninstallFeature,
} from './api';
import { client } from '@/ReactQueryProvider';
import { useReloadActiveDepartment } from '../insights/zenchef-analytics/hooks';
import { AccountingFeature, InstalledFeature } from './types';
import { IntegrationTab, featuresOfTab, tabKey } from './tabs';
import { withFreshSetupState } from './dimona/procedure';
import { EasyOnlineStatus, fetchEasyOnlineStatus, uninstallEasyOnline } from './easy-online/api';
import { fetchPartnerActivationStatus, PartnerActivationStatus } from './partner-activation/api';
import {
  hasPartnerActivationTiles,
  isPartnerActivationSlug,
  partnerActivationPendingIds,
} from './partner-activation/installed';
import {
  easyOnlineInstalledIds,
  easyOnlinePendingIds,
  hasEasyOnlineTiles,
  isEasyOnlineSlug,
  sortCatalog,
  visibleCatalog,
} from './easy-online/installed';

interface Props {
  className?: string;
  /** One of the seven business tabs (./tabs): the whole catalogue is read, this tab's cards drawn. */
  tab: IntegrationTab;
}

const BLUE = {
  gradient: 'linear-gradient(135deg, #E8F0FE 0%, #D4E4FC 100%)',
  bgLight: '#EEF4FF',
  accent: '#4A7BF7',
};
const GREEN = {
  gradient: 'linear-gradient(135deg, #E8F8F0 0%, #D1F0E0 100%)',
  bgLight: '#EEFBF4',
  accent: '#34B76F',
};
const PURPLE = {
  gradient: 'linear-gradient(135deg, #F3EEFE 0%, #E6DCFC 100%)',
  bgLight: '#F5F0FF',
  accent: '#7C5CFC',
};

const tabConfig: Record<IntegrationTab, { icon: string; gradient: string; bgLight: string; accent: string }> = {
  pay: { icon: 'icon-money', ...GREEN },
  declarations: { icon: 'icon-onss-rsz', ...GREEN },
  pos: { icon: 'icon-basket', ...BLUE },
  management: { icon: 'icon-calendar-alt', ...BLUE },
  staffing: { icon: 'icon-outsource', ...PURPLE },
  'ai-api': { icon: 'icon-link', ...PURPLE },
  training: {
    icon: 'icon-newspaper',
    gradient: 'linear-gradient(135deg, #FEF3E8 0%, #FCE4CC 100%)',
    bgLight: '#FFF7F0',
    accent: '#E8853D',
  },
};

const IntegrationCategory: React.FC<Props> = ({ className, tab }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  const [allFeatures, setAllFeatures] = useState<AccountingFeature[]>([]);
  const [installedFeatures, setInstalledFeatures] = useState<InstalledFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<'all' | 'installed'>('all');
  const [activeFeature, setActiveFeature] = useState<AccountingFeature | null>(null);
  const [upgradePlans, setUpgradePlans] = useState<BillingPlansData | null>(null);
  const [upgradeVisible, setUpgradeVisible] = useState(false);
  const [upgradeNotice, setUpgradeNotice] = useState('');
  // The account's link with its social secretariat (v4): which secretariat tile is really installed, and pending.
  const [easyOnlineStatus, setEasyOnlineStatus] = useState<EasyOnlineStatus | null>(null);
  // A tile its partner activates (UCM): works by hand until the partner switches its automation on (v4).
  const [partnerActivationStatus, setPartnerActivationStatus] = useState<PartnerActivationStatus | null>(null);

  const config = tabConfig[tab];
  const isTraining = tab === 'training';

  const loadData = () => {
    if (!activeDepartmentId) return;
    setLoading(true);
    Promise.all([fetchAllFeatures(activeDepartmentId), fetchInstalledFeatures(activeDepartmentId)])
      .then(([everything, installed]) => {
        const all = featuresOfTab(everything, tab);
        setAllFeatures(all);
        setInstalledFeatures(installed);
        loadEasyOnlineStatus(all);
        loadPartnerActivationStatus(all);
      })
      .catch((err) => handleError(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [activeDepartmentId, tab]);

  /** Only a category showing a secretariat tile reads the status; a viewer who cannot read it keeps the plain list. */
  function loadEasyOnlineStatus(features: AccountingFeature[]): Promise<void> {
    if (!hasEasyOnlineTiles(features)) {
      setEasyOnlineStatus(null);
      return Promise.resolve();
    }
    return fetchEasyOnlineStatus()
      .then(setEasyOnlineStatus)
      .catch(() => setEasyOnlineStatus(null));
  }

  /** Only a category showing such a tile reads the status; a viewer who cannot read it sees the tile plainly installed. */
  function loadPartnerActivationStatus(features: AccountingFeature[]): Promise<void> {
    if (!hasPartnerActivationTiles(features)) {
      setPartnerActivationStatus(null);
      return Promise.resolve();
    }
    return fetchPartnerActivationStatus()
      .then(setPartnerActivationStatus)
      .catch(() => setPartnerActivationStatus(null));
  }

  // Linked to its secretariat, the account no longer sees the generic Easy Online tile it stands for.
  const catalog = useMemo(() => visibleCatalog(allFeatures, easyOnlineStatus), [allFeatures, easyOnlineStatus]);

  const installedFeatureIds = useMemo(
    () => easyOnlineInstalledIds(new Set(installedFeatures.map((f) => f.feature_id)), catalog, easyOnlineStatus),
    [installedFeatures, catalog, easyOnlineStatus],
  );

  // the payroll tile already installed, when the open one is a payroll tile too: one at a time
  const installedPayroll = useMemo(
    () =>
      activeFeature?.category === 'pay'
        ? catalog.find((f) => f.category === 'pay' && f.id !== activeFeature.id && installedFeatureIds.has(f.id)) ??
          null
        : null,
    [activeFeature, catalog, installedFeatureIds],
  );

  const pendingFeatureIds = useMemo(
    () =>
      new Set([
        ...Array.from(easyOnlinePendingIds(installedFeatureIds, catalog, easyOnlineStatus)),
        ...Array.from(partnerActivationPendingIds(installedFeatureIds, catalog, partnerActivationStatus)),
      ]),
    [installedFeatureIds, catalog, easyOnlineStatus, partnerActivationStatus],
  );

  const sortedFeatures = useMemo(() => sortCatalog(catalog), [catalog]);

  const displayedFeatures = useMemo(() => {
    if (filterMode === 'installed') {
      return sortedFeatures.filter((f) => installedFeatureIds.has(f.id));
    }
    return sortedFeatures;
  }, [sortedFeatures, filterMode, installedFeatureIds]);

  const installedCount = catalog.filter((f) => installedFeatureIds.has(f.id)).length;

  const reloadActiveDepartment = useReloadActiveDepartment();

  // An integration feeding turnover or covers changes the Performance menu
  // (insight sources) and may change the department units: refresh both. It can
  // also bring dashboard widgets (Zenchef turns the covers widgets on for the managers).
  const refreshInsightSources = () => {
    client.invalidateQueries({ queryKey: ['insight-sources'] });
    client.invalidateQueries({ queryKey: ['get-widgets'] });
    client.invalidateQueries({ queryKey: ['zenchef-status'] });
    reloadActiveDepartment();
  };

  const refreshGlobalFeatures = () => {
    if (!activeDepartmentId) return;
    refreshInsightSources();
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/accounting/features`, {
        params: { departmentId: activeDepartmentId },
      })
      .then(({ data }) => {
        dispatch({ type: 'SET_FEATURES_CONTEXT', payload: data as FeaturesContext });
        if (data.newPricing) {
          dispatch({ type: 'SET_FEATURES', payload: { old: [], new: data.features } });
          return;
        }
        return axios
          .get(`${process.env.REACT_APP_API_URL}/v3/get-features`, {
            params: { departmentId: activeDepartmentId },
          })
          .then(({ data }) => {
            dispatch({ type: 'SET_FEATURES', payload: { old: data as IFeature[], new: [] } });
          });
      })
      .catch(() => {});
  };

  const onFeatureClick = (feature: AccountingFeature) => {
    setActiveFeature(feature);
  };

  const onOpenFeatureById = (id: number) => {
    if (!activeDepartmentId) return;
    fetchFeature(activeDepartmentId, id, 'install')
      .then((feature) => {
        if (feature) setActiveFeature(feature);
      })
      .catch(handleError);
  };

  const onRequestUpgrade = (contextTitle: string) => {
    if (!activeDepartmentId) return;
    setUpgradeNotice(t('SETTINGS.INTEGRATIONS.DETAIL.UPGRADE_NOTICE', { name: contextTitle }));
    fetchBillingPlans(activeDepartmentId)
      .then((plans) => {
        setUpgradePlans(plans);
        setUpgradeVisible(true);
      })
      .catch(handleError);
  };

  /**
   * Reloads what is installed and the catalogue, and carries the fresh state (installed, setup pending)
   * into the open detail, which otherwise keeps the copy it was opened with until the page is refreshed.
   */
  const reloadCatalog = async () => {
    if (!activeDepartmentId) return;
    const [installed, everything] = await Promise.all([
      fetchInstalledFeatures(activeDepartmentId),
      fetchAllFeatures(activeDepartmentId),
    ]);
    const allFeat = featuresOfTab(everything, tab);
    setInstalledFeatures(installed);
    setAllFeatures(allFeat);
    setActiveFeature((open) => withFreshSetupState(open, allFeat));
    await loadEasyOnlineStatus(allFeat);
  };

  const onInstall = async (feature: AccountingFeature, data?: Record<string, unknown>): Promise<InstallResponse> => {
    if (!activeDepartmentId) throw new Error('No department');
    const response = await installFeature(activeDepartmentId, feature.id, data || {});
    await reloadCatalog();
    refreshGlobalFeatures();
    return response;
  };

  const onUpdate = async (feature: AccountingFeature, data?: Record<string, unknown>) => {
    if (!activeDepartmentId) return;
    await updateFeature(activeDepartmentId, feature.id, data || {});
    // Saving the settings can complete the setup (Dimona's ONSS connection): reload, or the tile stays pending.
    await reloadCatalog();
    refreshInsightSources();
  };

  const onUninstall = async (feature: AccountingFeature) => {
    if (!activeDepartmentId) return;
    // A secretariat tile goes through v4: on legacy pricing v3 only infers it and answers "not installed".
    if (isEasyOnlineSlug(feature.name)) {
      await uninstallEasyOnline();
    } else {
      await uninstallFeature(activeDepartmentId, feature.id);
    }
    await reloadCatalog();
    refreshGlobalFeatures();
  };

  const onLoadUpdateFields = async (feature: AccountingFeature) => {
    if (!activeDepartmentId) return undefined;
    return fetchFeature(activeDepartmentId, feature.id, 'update');
  };

  return (
    <div className={className}>
      <div className="integration-header" style={{ background: config.gradient }}>
        <div className="header-content">
          <div className="header-icon" style={{ background: config.accent }}>
            <i className={config.icon} />
          </div>
          <div className="header-text">
            <h2>{t(`${tabKey(tab)}.TITLE`)}</h2>
            <p>{t(`${tabKey(tab)}.DESCRIPTION`)}</p>
          </div>
        </div>
        <div className="header-stats">
          <div className="stat">
            <span className="stat-number">{catalog.length}</span>
            <span className="stat-label">{t('SETTINGS.INTEGRATIONS.SHOW_ALL')}</span>
          </div>
          {!isTraining && (
            <div className="stat">
              <span className="stat-number" style={{ color: config.accent }}>
                {installedCount}
              </span>
              <span className="stat-label">{t('SETTINGS.INTEGRATIONS.INSTALLED')}</span>
            </div>
          )}
        </div>
      </div>

      {!isTraining && (
        <div className="filter-bar">
          <div className="filter-tabs">
            <button
              className={`filter-tab ${filterMode === 'all' ? 'active' : ''}`}
              onClick={() => setFilterMode('all')}
              style={filterMode === 'all' ? { borderColor: config.accent, color: config.accent } : {}}
            >
              {t('SETTINGS.INTEGRATIONS.SHOW_ALL')} ({catalog.length})
            </button>
            <button
              className={`filter-tab ${filterMode === 'installed' ? 'active' : ''}`}
              onClick={() => setFilterMode('installed')}
              style={filterMode === 'installed' ? { borderColor: config.accent, color: config.accent } : {}}
            >
              {t('SETTINGS.INTEGRATIONS.SHOW_INSTALLED')} ({installedCount})
            </button>
          </div>
        </div>
      )}

      <div className="integration-grid">
        {loading ? (
          <div className="loader">
            <Spin size="large" />
          </div>
        ) : displayedFeatures.length > 0 ? (
          displayedFeatures.map((feature) => (
            <IntegrationCard
              key={feature.id}
              feature={feature}
              installed={installedFeatureIds.has(feature.id)}
              pendingActivation={pendingFeatureIds.has(feature.id)}
              accent={config.accent}
              bgLight={config.bgLight}
              onClick={onFeatureClick}
              isTraining={isTraining}
            />
          ))
        ) : (
          <div className="empty-state">
            <div className="empty-icon" style={{ background: config.bgLight }}>
              <i className={config.icon} style={{ color: config.accent }} />
            </div>
            <p>{t('SETTINGS.INTEGRATIONS.NO_INTEGRATIONS')}</p>
          </div>
        )}
      </div>

      <IntegrationDetailModal
        feature={activeFeature}
        installed={activeFeature ? installedFeatureIds.has(activeFeature.id) : false}
        easyOnlineStatus={activeFeature && isEasyOnlineSlug(activeFeature.name) ? easyOnlineStatus : null}
        partnerActivationStatus={
          activeFeature && isPartnerActivationSlug(activeFeature.name) ? partnerActivationStatus : null
        }
        installedData={
          activeFeature ? installedFeatures.find((f) => f.feature_id === activeFeature.id)?.data || null : null
        }
        departmentId={activeDepartmentId}
        accent={config.accent}
        bgLight={config.bgLight}
        onClose={() => setActiveFeature(null)}
        onInstall={onInstall}
        onUpdate={onUpdate}
        onUninstall={onUninstall}
        onLoadUpdateFields={onLoadUpdateFields}
        onOpenFeatureById={onOpenFeatureById}
        onRequestUpgrade={onRequestUpgrade}
        isTraining={isTraining}
        installedPayroll={installedPayroll}
      />

      <ModalUpgradePlan
        visible={upgradeVisible}
        onClose={() => setUpgradeVisible(false)}
        packs={upgradePlans?.packs ?? []}
        features={upgradePlans?.features ?? []}
        currentPackId={upgradePlans?.currentPricing?.currentPackId ?? null}
        onPlanChanged={loadData}
        noticeMessage={upgradeNotice}
      />
    </div>
  );
};

export default styled(IntegrationCategory)`
  .integration-header {
    border-radius: 16px;
    padding: 28px 32px;
    margin-bottom: 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;

    .header-content {
      display: flex;
      align-items: center;
      gap: 20px;
      flex: 1;
    }

    .header-icon {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      i {
        font-size: 22px;
        color: #fff;
      }
    }

    .header-text {
      h2 {
        font-size: 20px;
        font-weight: 700;
        margin: 0 0 4px 0;
        color: #1a1a2e;
      }
      p {
        font-size: 13px;
        color: #5a6275;
        margin: 0;
        line-height: 1.5;
      }
    }

    .header-stats {
      display: flex;
      gap: 24px;
      flex-shrink: 0;

      .stat {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 8px 16px;
        background: rgba(255, 255, 255, 0.7);
        border-radius: 12px;
        min-width: 80px;

        .stat-number {
          font-size: 22px;
          font-weight: 700;
          color: #1a1a2e;
          line-height: 1.2;
        }
        .stat-label {
          font-size: 11px;
          color: #7f8894;
          text-transform: uppercase;
          letter-spacing: 0.3px;
          white-space: nowrap;
        }
      }
    }
  }

  .filter-bar {
    margin-bottom: 20px;

    .filter-tabs {
      display: flex;
      gap: 8px;
    }

    .filter-tab {
      padding: 8px 18px;
      border-radius: 20px;
      border: 1.5px solid #e2e6ef;
      background: #fff;
      color: #7f8894;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        border-color: #c5cdd8;
        color: #4a5568;
      }
      &.active {
        background: #fff;
        font-weight: 600;
      }
    }
  }

  .integration-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    grid-auto-rows: 1fr;
    gap: 16px;
  }

  .loader {
    grid-column: 1 / -1;
    display: flex;
    justify-content: center;
    padding: 60px 0;
  }

  .empty-state {
    grid-column: 1 / -1;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 60px 0;
    gap: 16px;

    .empty-icon {
      width: 64px;
      height: 64px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      i {
        font-size: 28px;
      }
    }

    p {
      color: #7f8894;
      font-size: 14px;
    }
  }
`;
