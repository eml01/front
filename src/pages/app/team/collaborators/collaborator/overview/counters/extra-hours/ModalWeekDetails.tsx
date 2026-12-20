import { useAppState } from '@/hooks/use-app-state';
import Tag from '@/pages/app/components/Tag';
import colors from '@/styles/colors';
import { getContrast, minutesToHoursAndMinutes } from '@/utils';
import { Modal, Table } from 'antd';
import moment from 'moment';
import 'moment-timezone';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useWeekDetailsTable } from '../hooks';
import { SummaryRow } from './components';
import { ModalTitleContainer, ModalTitleSource, RECUP_BACKGROUND } from './styles';
import { CounterDay, V4UserCounters } from './types';
import { calculateColumnIndices, contractHoursToHoursString, getBalanceCellColor, getDateColors } from './utils';

moment.tz.setDefault('Atlantic/Reykjavik');

export interface IDayExtraHour extends CounterDay {
  type: string;
  id: string;
  hoursWeek: number;
}

interface Props {
  selectedWeek: {
    title: string;
    dataSource: IDayExtraHour[] | null;
    contractSource: string;
    contractHours: number;
    total: number;
    plannedHours: number;
    clockedHours: number;
    totalClockedHours: number;
    totalPlannedHours: number;
    displayClocking: boolean;
    recup: boolean | number;
    difference: number;
    absenceHours: number;
    plannedWorkedHours: number;
    clockedWorkedHours: number;
    recupHours: number;
    contractPlannedDifferenceHours: number;
    contractClockedDifferenceHours: number;
    balancePlannedHours: number;
    balanceClockedHours: number;
    balanceHours: number;
    unfinished: boolean;
  } | null;
  counters: V4UserCounters | null;
  onClose: () => void;
}

const StyledModal = styled(Modal)`
  .contract-cell-highlight {
    background-color: #d8e8d8 !important;
  }

  .summary-cell {
    padding: 8px 16px !important;
  }

  .contract-diff-cell {
    padding: 0 !important;

    > div {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 8px 16px;
    }
  }
`;

const ModalWeekDetails: React.FC<Props> = ({ selectedWeek, counters, onClose }) => {
  const { t } = useTranslation();
  const { features } = useAppState();

  const isDifference = selectedWeek?.contractSource === 'plan_clock';
  const hasPlanning = !!selectedWeek?.contractSource?.startsWith('planning_') || isDifference;
  const hasClocking = !!selectedWeek?.contractSource?.startsWith('clocking_') || isDifference;
  const displayContract = counters?.displayContract !== false;
  const scheduleContractual =
    counters?.contractSources?.includes('planning_schedule_contractual') ||
    counters?.contractSources?.includes('clocking_schedule_contractual');

  const { columns } = useWeekDetailsTable(counters, selectedWeek);

  // Detect duplicate dates and assign colors
  const dateColors = useMemo(() => getDateColors(selectedWeek?.dataSource || null), [selectedWeek?.dataSource]);

  // Modify columns to add border on date column for duplicates
  const modifiedColumns = useMemo(() => {
    return columns.map((col) => {
      if (col.dataIndex === 'date') {
        return {
          ...col,
          onCell: (record: IDayExtraHour) => {
            const dateKey = moment(record.date).format('YYYY-MM-DD');
            const color = dateColors.get(dateKey);
            return {
              style: color
                ? {
                    borderLeft: `3px solid ${color}`,
                    paddingLeft: '8px',
                  }
                : {},
            };
          },
        };
      }
      return col;
    });
  }, [columns, dateColors]);

  // Calculate column indices
  const { plannedIndex, clockingIndex } = useMemo(
    () => calculateColumnIndices(hasPlanning, hasClocking, displayContract),
    [hasPlanning, hasClocking, displayContract],
  );

  // Calculate balance cell background colors
  const balancePlannedCellColor = useMemo(
    () => {
      if (!selectedWeek) return 'hsl(0, 70%, 85%)';
      // If hasClocking is true, planned balance should always be gray
      if (hasClocking) return '#F2F2F2';
      // Otherwise, use the normal color logic
      return getBalanceCellColor(selectedWeek.balancePlannedHours, selectedWeek.balanceClockedHours, false);
    },
    [selectedWeek, hasClocking],
  );

  const balanceClockedCellColor = useMemo(
    () =>
      selectedWeek
        ? getBalanceCellColor(selectedWeek.balancePlannedHours, selectedWeek.balanceClockedHours, hasClocking)
        : 'hsl(0, 70%, 85%)',
    [selectedWeek, hasClocking],
  );

  // Convert contract hours
  const contractHoursString = useMemo(() => contractHoursToHoursString(selectedWeek?.contractHours), [
    selectedWeek?.contractHours,
  ]);

  // Memoize onRow function to ensure recup background is always applied correctly
  const handleRow = useMemo(
    () => (record: IDayExtraHour) => {
      // Robust check for recup: handle both boolean true and truthy values (1, "1", etc.)
      const isRecup = Boolean(record.recup) || (record as any).recup === 1 || (record as any).recup === '1';
      return {
        style: {
          backgroundColor: isRecup ? RECUP_BACKGROUND : 'inherit',
        },
      };
    },
    [],
  );

  const renderSummary = () => {
    if (!selectedWeek) return null;

    const shouldShowWorkedHours =
      (selectedWeek.plannedWorkedHours > 0 || selectedWeek.clockedWorkedHours > 0) && !isDifference;
    const shouldShowAbsence = selectedWeek.absenceHours !== 0 && !isDifference;
    const shouldShowRecupHours = selectedWeek.recupHours !== 0;
    const shouldShowContract = contractHoursString && selectedWeek.contractHours && !isDifference;
    const shouldShowBalance =
      (selectedWeek.balancePlannedHours !== 0 || selectedWeek.balanceClockedHours !== 0) && !isDifference;
    const shouldShowTotal = !shouldShowBalance || isDifference;

    return (
      <Table.Summary fixed>
        {/* Worked Hours Row */}
        {shouldShowWorkedHours && (
          <SummaryRow
            label={t('EXTRA_HOURS.WORKED_HOURS')}
            plannedIndex={plannedIndex}
            clockingIndex={clockingIndex}
            hasClocking={hasClocking}
            plannedValue={selectedWeek.plannedWorkedHours}
            clockedValue={selectedWeek.clockedWorkedHours}
            showContractHighlight
            scheduleContractual={scheduleContractual}
          />
        )}

        {/* Absence Hours Row */}
        {shouldShowAbsence && (
          <SummaryRow
            label={t('EXTRA_HOURS.ABSENCE_HOURS')}
            plannedIndex={plannedIndex}
            clockingIndex={clockingIndex}
            hasClocking={hasClocking}
            plannedValue={selectedWeek.absenceHours}
            clockedValue={selectedWeek.absenceHours}
            showContractHighlight
            scheduleContractual={scheduleContractual}
          />
        )}

        {/* Recup Hours Row */}
        {shouldShowRecupHours && (
          <SummaryRow
            label={t('EXTRA_HOURS.RECOVERY_HOURS')}
            plannedIndex={plannedIndex}
            clockingIndex={clockingIndex}
            hasClocking={hasClocking}
            plannedValue={selectedWeek.recupHours}
            clockedValue={selectedWeek.recupHours}
            showContractHighlight
            showSign
            isDifference={isDifference}
            balanceValue={selectedWeek.balanceClockedHours}
            scheduleContractual={scheduleContractual}
          />
        )}

        {/* Contract Total Row */}
        {shouldShowContract && (
          <SummaryRow
            label={t('EXTRA_HOURS.TOTAL_CONTRACT_WEEK', { hours: contractHoursString })}
            plannedIndex={plannedIndex}
            clockingIndex={clockingIndex}
            hasClocking={hasClocking}
            plannedValue={selectedWeek.totalPlannedHours}
            clockedValue={selectedWeek.totalClockedHours}
            showContractHighlight
            plannedTooltip={`${minutesToHoursAndMinutes(selectedWeek.totalPlannedHours)} - ${contractHoursString}h`}
            clockedTooltip={`${minutesToHoursAndMinutes(selectedWeek.totalClockedHours)} - ${contractHoursString}h`}
            plannedSubtext={minutesToHoursAndMinutes(selectedWeek.contractPlannedDifferenceHours, true)}
            clockedSubtext={minutesToHoursAndMinutes(selectedWeek.contractClockedDifferenceHours, true)}
            scheduleContractual={scheduleContractual}
          />
        )}

        {/* Balance Row */}
        {shouldShowBalance && (
          <Table.Summary.Row style={{ fontWeight: 'bold', backgroundColor: '#F2F2F2' }}>
            <Table.Summary.Cell index={0} colSpan={scheduleContractual?3:2} className="summary-cell" align="right">
              {t('GLOBAL.BALANCE')}
            </Table.Summary.Cell>
            <Table.Summary.Cell index={plannedIndex} align="center" className="summary-cell contract-diff-cell">
              <div style={{ backgroundColor: balancePlannedCellColor }}>
                {minutesToHoursAndMinutes(selectedWeek.balancePlannedHours, true)}
              </div>
            </Table.Summary.Cell>
            {hasClocking && (
              <Table.Summary.Cell index={clockingIndex} align="center" className="summary-cell contract-diff-cell">
                <div style={{ backgroundColor: balanceClockedCellColor }}>
                  {minutesToHoursAndMinutes(selectedWeek.balanceClockedHours, true)}
                </div>
              </Table.Summary.Cell>
            )}
          </Table.Summary.Row>
        )}

        {/* Total Row */}
        {shouldShowTotal && (
          <Table.Summary.Row style={{ fontWeight: 'bold', backgroundColor: '#F2F2F2' }}>
            <Table.Summary.Cell index={0} colSpan={scheduleContractual?3:2} className="summary-cell" align="right">
              {t('GLOBAL.TOTAL')}
            </Table.Summary.Cell>
            {hasPlanning && (
              <Table.Summary.Cell
                index={plannedIndex}
                align="center"
                className={`summary-cell contract-diff-cell ${!hasClocking ? 'contract-cell-highlight' : ''}`}
              >
                {minutesToHoursAndMinutes(selectedWeek.totalPlannedHours)}
              </Table.Summary.Cell>
            )}
            {hasClocking && (
              <Table.Summary.Cell
                index={clockingIndex}
                align="center"
                className={`summary-cell contract-diff-cell ${hasClocking ? 'contract-cell-highlight' : ''}`}
              >
                {minutesToHoursAndMinutes(selectedWeek.totalClockedHours)}
              </Table.Summary.Cell>
            )}
            {scheduleContractual && (
              <Table.Summary.Cell index={clockingIndex} align="center" className="summary-cell contract-diff-cell">
                {minutesToHoursAndMinutes(selectedWeek.contractHours)}
              </Table.Summary.Cell>
            )}
            {(isDifference || scheduleContractual) && (
              <Table.Summary.Cell index={clockingIndex} align="center" className="summary-cell contract-diff-cell">
                {minutesToHoursAndMinutes(
                  hasClocking ? selectedWeek.balanceClockedHours : selectedWeek.balancePlannedHours,
                  true,
                )}
              </Table.Summary.Cell>
            )}
          </Table.Summary.Row>
        )}
      </Table.Summary>
    );
  };

  return (
    <StyledModal
      title={
        <ModalTitleContainer>
          <span>{selectedWeek?.title}</span>
          {selectedWeek?.contractSource && selectedWeek.contractSource !== 'none' && (
            <ModalTitleSource style={{ display: 'inline-flex', alignItems: 'center' }}>
              {t(`GLOBAL.COUNTER_HOURS_SOURCE_OPTIONS.${selectedWeek.contractSource}`)}
              {selectedWeek.contractSource.startsWith('planning_') && (
                <Tag
                  name={t('GLOBAL.PLANNING')}
                  background={colors.blueLightPastel}
                  color={getContrast(colors.blueLightPastel)}
                  style={{ marginLeft: 6 }}
                />
              )}
              {selectedWeek.contractSource.startsWith('clocking_') && (
                <Tag
                  name={t('GLOBAL.CLOCKING')}
                  background={colors.redDark}
                  color={getContrast(colors.redDark)}
                  style={{ marginLeft: 6 }}
                />
              )}
              {selectedWeek.contractSource === 'plan_clock' && (
                <Tag
                  name={t('GLOBAL.DIFFERENCE')}
                  background={colors.greenLight}
                  color={getContrast(colors.greenLight)}
                  style={{ marginLeft: 6 }}
                />
              )}
            </ModalTitleSource>
          )}
        </ModalTitleContainer>
      }
      visible={!!selectedWeek}
      onCancel={onClose}
      getContainer={false}
      forceRender
      footer={null}
      width={800}
    >
      <Table
        dataSource={selectedWeek?.dataSource || []}
        columns={modifiedColumns}
        rowKey="id"
        pagination={false}
        rowClassName={(record: any) => record.status}
        onRow={handleRow}
        summary={renderSummary}
      />
       {selectedWeek?.unfinished && (
         <div style={{ marginTop: 16, color: colors.red, fontSize: 12, textAlign: 'center', whiteSpace: 'pre-line' }}>
          {t('EXTRA_HOURS.WEEK_NOT_FINISHED_WARNING')}
        </div>
       )}
    </StyledModal>
  );
};

export default ModalWeekDetails;
