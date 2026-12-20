import React, { FC, useEffect } from 'react';
import moment from 'moment';
import colors from '@/styles/colors';
import styled from 'styled-components';
import { Tooltip } from 'antd';
import Icon from '@/components/icon/Icon';
import { useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { AccountLevel, DateLevel, Tab } from './types';
import { getSmartAnalyticsData, useAccountsForUser } from './hooks';
import { accountLevelOptions, dateLevelOptions, getAccountIdsForEachLevel, getNameByIds } from './utils';
import {
  AccountLevelSelect,
  Download,
  GraphView,
  Refresh,
  SideMenu,
  SmartAnalyticsDateRangePicker,
  SmartAnalyticsRadio,
  SmartAnalyticsSelect,
  TableView,
  Widget,
} from './components';

type SmartAnalyticsPageProps = {
  className?: string;
};

// Type de chart par defaut par tab. Si rien en localStorage pour ce tab,
// le defaut sert. Le user peut toujours changer manuellement.
// Defaut global = 'line'. Override seulement quand on veut autre chose.
const DEFAULT_CHART_TYPE_BY_TAB: Partial<Record<Tab, 'area' | 'line' | 'bar' | 'bar-stacked'>> = {
  'labour-cost-mix': 'bar-stacked',
};

const SmartAnalyticsPage: FC<SmartAnalyticsPageProps> = ({ className }) => {
  const history = useHistory();
  const currentTab: Tab = (history.location.pathname.split('/').pop() as Tab) || 'planned-vs-clocking';
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();

  const searchParams = new URLSearchParams(history.location.search);
  const selectedIds: string[] = searchParams.getAll('selected-ids');
  const endDate = searchParams.get('end-date') || '';
  const startDate = searchParams.get('start-date') || '';
  const graphFieldDisplay = searchParams.get('graph-field-display') || '';
  const dateLevel: DateLevel = (searchParams.get('date-level') as DateLevel) || 'week';
  const accountLevel: AccountLevel = (searchParams.get('account-level') as AccountLevel) || 'account';

  const { accounts, loading: accountsLoading } = useAccountsForUser();
  const nameByIds = getNameByIds(accounts);

  const { accountIds, departmentIds, sectionIds } = getAccountIdsForEachLevel(
    accounts || [],
    accountLevel,
    selectedIds,
  );
  const { loading, widgets, tableData, graphData, graphFieldOptions: hookGraphFieldOptions } = getSmartAnalyticsData(
    currentTab,
    graphFieldDisplay,
    startDate,
    endDate,
    dateLevel,
    accountLevel,
    nameByIds,
    accountIds,
    accountLevel === 'department' ? departmentIds : [],
    accountLevel === 'section' ? sectionIds : [],
  );

  const addQueryParams = (params: Record<string, string | string[]>) => {
    const sp = new URLSearchParams(history.location.search);

    Object.entries(params).forEach(([key, value]) => {
      sp.delete(key);

      if (Array.isArray(value)) {
        value.forEach((v) => sp.append(key, v));
      } else {
        sp.set(key, value);
      }
    });

    history.replace({
      pathname: history.location.pathname,
      search: sp.toString(),
    });
    localStorage.setItem('smart-analytics-filters', sp.toString());
  };

  const addQueryParam = (key: string, value: string | string[]) => {
    addQueryParams({ [key]: value });
  };

  useEffect(() => {
    if (history.location.search === '') {
      const storedFilters = localStorage.getItem('smart-analytics-filters');
      if (storedFilters) {
        history.replace({
          pathname: history.location.pathname,
          search: storedFilters,
        });
        return;
      }

      addQueryParams({
        'selected-ids': [activeDepartment!.accountId!],
        'date-level': 'month',
        'account-level': 'account',
        'end-date': moment().endOf('month').format('YYYY-MM-DD'),
        'start-date': moment().subtract(12, 'months').startOf('month').format('YYYY-MM-DD'),
      });
    }
  }, [history.location.search]);

  // Renvoie les IDs par defaut pour un niveau donne, scope au compte actif.
  // Fallback sur tous les comptes accessibles si le compte actif n'a rien au
  // niveau demande (ex: clic sur Section alors que le compte actif n'en a pas).
  const getDefaultIdsForLevel = (level: AccountLevel): string[] => {
    if (!accounts || accounts.length === 0) return [];
    const currentAccountId = activeDepartment?.accountId ? String(activeDepartment.accountId) : null;
    const currentAccount = currentAccountId ? accounts.find((a) => String(a.id) === currentAccountId) : null;

    if (level === 'account') {
      return currentAccountId ? [currentAccountId] : [String(accounts[0].id)];
    }

    if (level === 'department') {
      const ids = currentAccount?.departments.map((d) => String(d.id)) ?? [];
      if (ids.length > 0) return ids;
      return accounts.flatMap((a) => a.departments).map((d) => String(d.id));
    }

    // section
    const ids = currentAccount?.departments.flatMap((d) => d.sections).map((s) => String(s.id)) ?? [];
    if (ids.length > 0) return ids;
    return accounts.flatMap((a) => a.departments).flatMap((d) => d.sections).map((s) => String(s.id));
  };

  // Au moins un compte accessible a-t-il des sections ? Sinon on cache l'onglet
  // Section (sinon : selection vide -> 422 + UX cassee).
  const hasAnySection = (accounts ?? []).some((a) => a.departments?.some((d) => (d.sections?.length ?? 0) > 0));

  // Si aucune selection valide au niveau courant, retombe sur les IDs par defaut
  // (tous les items du niveau pour le compte actif). Couvre les cas :
  // - filtres stockes en localStorage devenus invalides apres scope par user
  // - changement d'onglet account/department/section avec selection vide
  // - clear manuel
  useEffect(() => {
    if (accountsLoading || !accounts || !activeDepartment?.accountId) return;

    const selectedIdsSet = new Set(selectedIds);
    let hasValidSelection = false;

    if (accountLevel === 'account') {
      hasValidSelection = accounts.some((a) => selectedIdsSet.has(String(a.id)));
    } else if (accountLevel === 'department') {
      hasValidSelection = accounts.some((a) =>
        a.departments?.some((d) => selectedIdsSet.has(String(d.id))),
      );
    } else if (accountLevel === 'section') {
      hasValidSelection = accounts.some((a) =>
        a.departments?.some((d) => d.sections?.some((s) => selectedIdsSet.has(String(s.id)))),
      );
    }

    if (!hasValidSelection) {
      const defaultIds = getDefaultIdsForLevel(accountLevel);
      if (defaultIds.length > 0) {
        addQueryParams({ 'selected-ids': defaultIds });
      } else {
        // Aucun item au niveau demande pour le compte actif : repli sur compte.
        addQueryParams({
          'selected-ids': [String(activeDepartment.accountId)],
          'account-level': 'account',
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountsLoading, accounts, activeDepartment?.accountId, accountLevel]);

  useEffect(() => {
    const validFields = (hookGraphFieldOptions ?? tableData?.columns?.slice(1).map((c: any) => ({ value: c.dataIndex })) ?? [])
      .map((o: any) => o.value);
    if (validFields.length === 0) return;
    if (!graphFieldDisplay || !validFields.includes(graphFieldDisplay)) {
      addQueryParam('graph-field-display', validFields[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hookGraphFieldOptions, tableData?.columns, currentTab]);

  const noSubMenuTabs: Tab[] = ['sales-forecast-vs-actual-sales', 'planned-vs-clocking'];

  // Si le hook expose graphFieldOptions explicitement, on l'utilise (permet
  // de filtrer/customiser les sous-items du SideMenu independamment du
  // tableau). Sinon fallback sur les colonnes du tableau.
  const graphFieldOptions =
    hookGraphFieldOptions ??
    tableData?.columns?.slice(1).map(({ title, dataIndex }: any) => ({
      label: title,
      value: dataIndex,
    })) ??
    [];

  return (
    <div className={className}>
      <span className={'title'}>Smart Analytics</span>
      <div className={'smart-analytics-page-wrapper'}>
        <SideMenu
          tab={currentTab}
          fieldOptions={!noSubMenuTabs.includes(currentTab) ? graphFieldOptions : undefined}
          selectedField={graphFieldDisplay || graphFieldOptions[0]?.value}
          onFieldChange={(value) => addQueryParam('graph-field-display', value)}
        />
        <div className={'smart-analytics-page-content-wrapper'}>
          <div className={'filters-wrapper'}>
            <SmartAnalyticsDateRangePicker
              picker={dateLevel}
              range={[moment(startDate), moment(endDate)]}
              onChange={(values) => {
                addQueryParams({
                  'start-date': values[0].format('YYYY-MM-DD'),
                  'end-date': values[1].format('YYYY-MM-DD'),
                });
              }}
            />
            <SmartAnalyticsSelect
              value={dateLevel}
              options={dateLevelOptions(t)}
              onChange={(value) => addQueryParam('date-level', value)}
            />
            <SmartAnalyticsRadio
              value={accountLevel}
              options={accountLevelOptions(t).filter((o) => o.value !== 'section' || hasAnySection)}
              onChange={(value) => {
                let newIds =
                  value === 'account' ? accountIds : value === 'department' ? departmentIds : sectionIds;
                if (newIds.length === 0) {
                  newIds = getDefaultIdsForLevel(value as AccountLevel);
                }
                addQueryParams({
                  'account-level': value,
                  'selected-ids': newIds,
                });
              }}
            />
            {accounts && (
              <AccountLevelSelect
                accounts={accounts}
                values={selectedIds}
                accountLevel={accountLevel}
                nameByIds={nameByIds}
                onChange={(value) => addQueryParam('selected-ids', value)}
              />
            )}
            <div className={'filters-actions'}>
              <Tooltip title={t('smart-analytics.INFO_TOOLTIP')} placement={'topRight'}>
                <span className={'info-tooltip'}>
                  <Icon icon={['fas', 'circle-info']} />
                </span>
              </Tooltip>
              <Refresh />
              <Download
                tab={currentTab}
                filename={`smart-analytics-${currentTab}-${startDate}-${endDate}`}
                startDate={startDate}
                endDate={endDate}
                dateLevel={dateLevel}
                accountIds={accountIds}
                departmentIds={accountLevel === 'department' ? departmentIds : []}
                sectionIds={accountLevel === 'section' ? sectionIds : []}
                disabled={!startDate || !endDate || !accountIds.length}
              />
            </div>
          </div>
          <div className={'widgets-wrapper'}>
            {widgets.map((w, i) => (
              <Widget key={i} {...w} index={i} />
            ))}
          </div>
          <GraphView
            data={graphData}
            fieldOptions={graphFieldOptions}
            selectedField={graphFieldDisplay || graphFieldOptions[0]?.value}
            onFieldChange={(value) => addQueryParam('graph-field-display', value)}
            hideFieldSelect
            tab={currentTab}
            defaultChartType={DEFAULT_CHART_TYPE_BY_TAB[currentTab] ?? 'line'}
          />
          <TableView
            loading={loading}
            tableData={tableData}
            selectedIdsCount={selectedIds.length}
            selectedField={graphFieldDisplay || graphFieldOptions[0]?.value}
          />
        </div>
      </div>
    </div>
  );
};

const SmartAnalyticsPageStyled = styled(SmartAnalyticsPage)`
  margin: 20px;

  .title {
    color: ${colors.green};
    font-size: 16px;
    font-weight: 700;
    margin-bottom: 12px;
    display: inline-block;
  }

  .smart-analytics-page-wrapper {
    display: flex;
    gap: 16px;

    .smart-analytics-page-content-wrapper {
      width: 100%;
      display: flex;
      flex-direction: column;
      overflow-x: hidden;
      gap: 16px;

      .filters-wrapper {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        align-items: center;

        .filters-actions {
          margin-left: auto;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .info-tooltip {
          color: ${colors.grey};
          cursor: help;
          font-size: 16px;
          display: inline-flex;
          align-items: center;
          padding: 0 4px;
        }

        .filters-actions button {
          margin-left: 0;
        }
      }

      .widgets-wrapper {
        display: flex;
        width: 100%;
        gap: 12px;
      }
    }
  }
`;

export default SmartAnalyticsPageStyled;
