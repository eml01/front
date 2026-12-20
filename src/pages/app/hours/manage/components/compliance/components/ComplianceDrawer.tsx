import colors from '@/styles/colors';
import { ExclamationCircleFilled } from '@ant-design/icons';
import { Button, Drawer, Empty, message, Spin } from 'antd';
import moment from 'moment';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useDismissAnomalies } from '../hooks';
import { anomalyKey, IComplianceAnomaly, IComplianceDismissalItem, IComplianceReport } from '../types';
import AnomalySection from './AnomalySection';
import ComplianceScore from './Score';
import FilterBar, { AnomalyFamily, EmployeeOption, FAMILY_RULES } from './FilterBar';

interface Props {
  visible: boolean;
  onClose: () => void;
  loading: boolean;
  report: IComplianceReport | null;
  onRefresh?: () => void | Promise<void>;
  onAction?: (anomaly: IComplianceAnomaly) => void;
}

const ComplianceDrawer: React.FC<Props> = ({ visible, onClose, loading, report, onRefresh, onAction }) => {
  const { t } = useTranslation();
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [selectedMap, setSelectedMap] = useState<Map<string, IComplianceAnomaly>>(new Map());
  const [filterEmployees, setFilterEmployees] = useState<number[]>([]);
  const [filterFamilies, setFilterFamilies] = useState<AnomalyFamily[]>([]);
  const { dismiss, loading: dismissing } = useDismissAnomalies();

  // Reset selection + filters whenever a new report is loaded.
  useEffect(() => {
    setSelectedKeys(new Set());
    setSelectedMap(new Map());
    setFilterEmployees([]);
    setFilterFamilies([]);
  }, [report]);

  const allAnomalies = report?.anomalies ?? [];

  const employeeOptions = useMemo<EmployeeOption[]>(() => {
    const byId = new Map<number, string>();
    allAnomalies.forEach((a) => {
      if (a.ressource_record_id && a.ressource_name && !byId.has(a.ressource_record_id)) {
        byId.set(a.ressource_record_id, a.ressource_name);
      }
    });
    return Array.from(byId.entries()).map(([id, name]) => ({ id, name }));
  }, [allAnomalies]);

  const availableFamilies = useMemo<AnomalyFamily[]>(() => {
    const present = new Set<string>(allAnomalies.map((a) => a.code));
    return (Object.keys(FAMILY_RULES) as AnomalyFamily[]).filter((f) =>
      FAMILY_RULES[f].some((code) => present.has(code)),
    );
  }, [allAnomalies]);

  const filteredAnomalies = useMemo(() => {
    if (filterEmployees.length === 0 && filterFamilies.length === 0) return allAnomalies;
    const activeCodes = new Set(filterFamilies.flatMap((f) => FAMILY_RULES[f]));
    return allAnomalies.filter((a) => {
      if (filterEmployees.length > 0) {
        if (!a.ressource_record_id || !filterEmployees.includes(a.ressource_record_id)) return false;
      }
      if (filterFamilies.length > 0 && !activeCodes.has(a.code)) return false;
      return true;
    });
  }, [allAnomalies, filterEmployees, filterFamilies]);

  const critical = useMemo(() => filteredAnomalies.filter((a) => a.severity === 'critical'), [filteredAnomalies]);
  const warning = useMemo(() => filteredAnomalies.filter((a) => a.severity === 'warning'), [filteredAnomalies]);
  const passedRules = useMemo(
    () => (report?.rules ?? []).filter((r) => r.passed).map((r) => r.code),
    [report],
  );

  const toggleOne = useCallback((a: IComplianceAnomaly) => {
    const key = anomalyKey(a);
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(key)) next.delete(key);
      else next.set(key, a);
      return next;
    });
  }, []);

  const toggleMany = useCallback((anomalies: IComplianceAnomaly[], targetState: boolean) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      anomalies.forEach((a) => {
        const k = anomalyKey(a);
        if (targetState) next.add(k);
        else next.delete(k);
      });
      return next;
    });
    setSelectedMap((prev) => {
      const next = new Map(prev);
      anomalies.forEach((a) => {
        const k = anomalyKey(a);
        if (targetState) next.set(k, a);
        else next.delete(k);
      });
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedKeys(new Set());
    setSelectedMap(new Map());
  }, []);

  const onDismiss = useCallback(async () => {
    if (selectedMap.size === 0) return;
    const items: IComplianceDismissalItem[] = Array.from(selectedMap.values()).map((a) => ({
      code: a.code,
      entity_type: a.entity_type ?? '',
      entity_id: a.entity_id ?? 0,
      ressource_record_id: a.ressource_record_id ?? undefined,
    }));
    try {
      const res = await dismiss(items);
      message.success(t('COMPLIANCE.DISMISS_SUCCESS', { count: res.dismissed }));
      clearSelection();
      if (onRefresh) await onRefresh();
    } catch (e) {
      // onError in useDismissAnomalies already surfaces via handleError.
    }
  }, [selectedMap, dismiss, clearSelection, onRefresh, t]);

  const periodLabel = report
    ? `${moment(report.period.start).format('L')} - ${moment(report.period.end).format('L')}`
    : '';

  const selectedCount = selectedKeys.size;

  // Only pass footer-related props when there's an actual action bar to show.
  // Passing footer=undefined still paints an empty .ant-drawer-footer slot
  // in AntD v4, hence the conditional spread.
  const footerProps = selectedCount > 0
    ? {
        footerStyle: { padding: 0, background: '#fff' },
        footer: (
          <ActionBar role="toolbar" aria-label={t('COMPLIANCE.SELECTION_BAR')}>
            <SelectionLabel>
              {t('COMPLIANCE.SELECTED_COUNT', { count: selectedCount })}
            </SelectionLabel>
            <BarActions>
              <Button onClick={clearSelection} disabled={dismissing}>
                {t('COMPLIANCE.CLEAR_SELECTION')}
              </Button>
              <Button type="primary" danger loading={dismissing} onClick={onDismiss}>
                {t('COMPLIANCE.DISMISS_SELECTED')}
              </Button>
            </BarActions>
          </ActionBar>
        ),
      }
    : {};

  return (
    <Drawer
      title={
        <DrawerHeader>
          <span>{t('COMPLIANCE.TITLE')}</span>
          {periodLabel && <Period>{periodLabel}</Period>}
        </DrawerHeader>
      }
      placement="right"
      width="80%"
      onClose={onClose}
      visible={visible}
      bodyStyle={{ background: '#f7f7f7', padding: 24 }}
      {...footerProps}
      extra={
        onRefresh && (
          <Button type="primary" onClick={() => onRefresh()} loading={loading}>
            {t('COMPLIANCE.REFRESH')}
          </Button>
        )
      }
    >
      {loading && !report && (
        <Center>
          <Spin size="large" />
        </Center>
      )}

      {!loading && !report && (
        <Center>
          <Empty description={t('COMPLIANCE.NO_DATA')} />
        </Center>
      )}

      {report && (
        <Body>
          {(report.meta?.departments_without_ca?.length ?? 0) > 0 && (
            <CaWarning role="status">
              <ExclamationCircleFilled />
              <span>{t('COMPLIANCE.NO_CA_WARNING')}</span>
            </CaWarning>
          )}
          <SummaryPanel>
            <ComplianceScore
              score={report.score}
              critical={report.counts.critical}
              warning={report.counts.warning}
              shiftsChecked={report.counts.shifts_checked}
            />
            {(employeeOptions.length > 0 || availableFamilies.length > 0) && (
              <FilterBar
                employees={employeeOptions}
                selectedEmployees={filterEmployees}
                onChangeEmployees={setFilterEmployees}
                availableFamilies={availableFamilies}
                selectedFamilies={filterFamilies}
                onChangeFamilies={setFilterFamilies}
              />
            )}
          </SummaryPanel>

          <Sections>
            <AnomalySection
              title={t('COMPLIANCE.SECTIONS.CRITICAL')}
              severity="critical"
              anomalies={critical}
              emptyLabel={t('COMPLIANCE.NO_CRITICAL')}
              defaultOpen
              onAction={onAction}
              selectedKeys={selectedKeys}
              onToggleSelect={toggleOne}
              onToggleSelectAll={toggleMany}
            />
            <AnomalySection
              title={t('COMPLIANCE.SECTIONS.WARNING')}
              severity="warning"
              anomalies={warning}
              emptyLabel={t('COMPLIANCE.NO_WARNING')}
              onAction={onAction}
              selectedKeys={selectedKeys}
              onToggleSelect={toggleOne}
              onToggleSelectAll={toggleMany}
            />
            <AnomalySection
              title={t('COMPLIANCE.SECTIONS.OK')}
              severity="ok"
              anomalies={[]}
              okRuleCodes={passedRules}
              emptyLabel={t('COMPLIANCE.NO_OK')}
            />
          </Sections>
        </Body>
      )}
    </Drawer>
  );
};

const DrawerHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const Period = styled.span`
  color: ${colors.grey};
  font-size: 13px;
  font-weight: normal;
`;

const Center = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 60px 0;
`;

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const Sections = styled.div`
  display: flex;
  flex-direction: column;
`;

const CaWarning = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background: #fff7e6;
  border: 1px solid #ffd591;
  border-radius: 6px;
  color: #ad6800;
  font-size: 12px;
  line-height: 1.4;
  .anticon {
    color: #fa8c16;
    font-size: 14px;
  }
`;

const SummaryPanel = styled.div`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 40px;
  align-items: center;
  padding: 24px;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #f0f0f0;
`;

const ActionBar = styled.div`
  padding: 12px 24px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.04);
`;

const SelectionLabel = styled.span`
  font-weight: 600;
  color: ${colors.blue};
`;

const BarActions = styled.div`
  display: flex;
  gap: 8px;
`;

export default ComplianceDrawer;
