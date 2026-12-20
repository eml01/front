import colors from '@/styles/colors';
import { minutesToHoursAndOrMinutes } from '@/utils';
import { ExportOutlined } from '@ant-design/icons';
import { Button, Checkbox } from 'antd';
import moment from 'moment';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { IComplianceAnomaly } from '../types';

interface Props {
  className?: string;
  anomaly: IComplianceAnomaly;
  onAction?: (anomaly: IComplianceAnomaly) => void;
  selected?: boolean;
  onToggleSelect?: (anomaly: IComplianceAnomaly) => void;
}

/**
 * Per-rule toggles for what context lines to render.
 * Defaults (unlisted codes) show shift only.
 */
const SHIFT_NAV_ACTIONS = new Set([
  'open_shift',
  'create_clocking',
  'send_dimona',
  'create_contract',
  'open_contract',
]);

const DISPLAY: Record<string, { shift: boolean; previous: boolean; clocking: boolean }> = {
  DIMONA_MISSING: { shift: true, previous: false, clocking: false },
  DIMONA_WITHOUT_SHIFT: { shift: false, previous: false, clocking: false },
  CONTRACT_MISSING_OR_EXPIRED: { shift: true, previous: false, clocking: false },
  REST_BETWEEN_SHIFTS: { shift: true, previous: true, clocking: false },
  LEGAL_PAUSE_MISSING: { shift: true, previous: false, clocking: false },
  CLOCKING_MISSING: { shift: true, previous: false, clocking: false },
  CLOCKING_NOT_TERMINATED: { shift: true, previous: false, clocking: true },
  CLOCKING_OVERRUN: { shift: true, previous: false, clocking: true },
  CLOCKING_DEVIATION: { shift: true, previous: false, clocking: true },
  CLOCKING_NO_BREAK: { shift: false, previous: false, clocking: true },
  CLOCKING_MANUAL: { shift: false, previous: false, clocking: true },
};

const enrichParams = (params: Record<string, unknown>): Record<string, unknown> => {
  const enriched: Record<string, unknown> = { ...params };
  const minuteToHmMap: Record<string, string> = {
    shift_minutes: 'shift_hm',
    required_pause_min: 'required_pause_hm',
    total_pause_min: 'total_pause_hm',
    clocked_minutes: 'clocked_hm',
    planned_minutes: 'planned_hm',
    deviation_minutes: 'deviation_hm',
    overrun_minutes: 'overrun_hm',
    threshold_minutes: 'threshold_hm',
  };
  Object.entries(minuteToHmMap).forEach(([src, dst]) => {
    const v = params[src];
    if (typeof v === 'number') enriched[dst] = minutesToHoursAndOrMinutes(v);
  });
  if (typeof params.gap_hours === 'number') enriched.gap_hm = minutesToHoursAndOrMinutes(params.gap_hours * 60);
  if (typeof params.min_hours === 'number') enriched.min_hm = minutesToHoursAndOrMinutes(params.min_hours * 60);
  if (typeof params.trigger_hours === 'number')
    enriched.trigger_hm = minutesToHoursAndOrMinutes(params.trigger_hours * 60);
  return enriched;
};

const AnomalyCard: React.FC<Props> = ({ className, anomaly, onAction, selected, onToggleSelect }) => {
  const { t } = useTranslation();

  const titleKey = `COMPLIANCE.RULES.${anomaly.code}.TITLE`;
  const descKey = `COMPLIANCE.RULES.${anomaly.code}.DESCRIPTION`;
  const actionKey = anomaly.suggested_action
    ? `COMPLIANCE.ACTIONS.${anomaly.suggested_action.toUpperCase()}`
    : null;

  const params = useMemo(() => enrichParams(anomaly.params ?? {}), [anomaly.params]);

  const display = DISPLAY[anomaly.code] ?? { shift: true, previous: false, clocking: false };

  const shift = anomaly.shift;
  const shiftStart = shift?.startdate ? moment(shift.startdate) : null;
  const shiftEnd = shift?.enddate ? moment(shift.enddate) : null;

  const previousShift = anomaly.previous_shift;
  const prevStart = previousShift?.startdate ? moment(previousShift.startdate) : null;
  const prevEnd = previousShift?.enddate ? moment(previousShift.enddate) : null;

  const dimona = anomaly.dimona;
  const dimonaStart = dimona?.period_start ? moment(dimona.period_start) : null;
  const dimonaEnd = dimona?.period_end ? moment(dimona.period_end) : null;

  const useTwoDateFormats = anomaly.code === 'REST_BETWEEN_SHIFTS';

  const renderPauseChip = () => {
    if (!shift) return null;
    if (shift.pause_minutes > 0) {
      const hasUnpaid = shift.unpaid_pause_minutes > 0 && shift.unpaid_pause_minutes !== shift.pause_minutes;
      return (
        <PauseChip>
          {t('COMPLIANCE.PAUSE')}: {minutesToHoursAndOrMinutes(shift.pause_minutes)}
          {hasUnpaid && ` (${minutesToHoursAndOrMinutes(shift.unpaid_pause_minutes)} ${t('COMPLIANCE.UNPAID')})`}
        </PauseChip>
      );
    }
    return (
      <PauseChip style={{ background: colors.orangeLight, color: colors.orange }}>
        {t('COMPLIANCE.NO_PAUSE')}
      </PauseChip>
    );
  };

  return (
    <Row className={className} data-selected={selected ? 'true' : undefined}>
      <SelectColumn onClick={(e) => e.stopPropagation()}>
        {onToggleSelect && (
          <Checkbox
            checked={!!selected}
            onChange={() => onToggleSelect(anomaly)}
            aria-label={t('COMPLIANCE.SELECT_ANOMALY')}
          />
        )}
      </SelectColumn>
      <Left>
        <Title>{t(titleKey, anomaly.code)}</Title>
        <Description>{t(descKey, { ...params, defaultValue: '' })}</Description>
      </Left>

      <Middle>
        {anomaly.ressource_name && <EmployeeName>{anomaly.ressource_name}</EmployeeName>}

        {display.previous && previousShift && (prevStart || prevEnd) && (
          <ShiftLine>
            {prevStart && <ShiftTime>{prevStart.format('ddd DD/MM HH:mm')}</ShiftTime>}
            {prevEnd && <ShiftSep>-</ShiftSep>}
            {prevEnd && (
              <ShiftTime>
                {useTwoDateFormats ? prevEnd.format('ddd DD/MM HH:mm') : prevEnd.format('HH:mm')}
              </ShiftTime>
            )}
          </ShiftLine>
        )}

        {display.shift && (shiftStart || shiftEnd) && (
          <ShiftLine>
            <LineLabel>{t('COMPLIANCE.SHIFT_LABEL')}</LineLabel>
            {shiftStart && <ShiftTime>{shiftStart.format('ddd DD/MM HH:mm')}</ShiftTime>}
            {shiftEnd && <ShiftSep>-</ShiftSep>}
            {shiftEnd && (
              <ShiftTime>
                {useTwoDateFormats ? shiftEnd.format('ddd DD/MM HH:mm') : shiftEnd.format('HH:mm')}
              </ShiftTime>
            )}
            {shift && shift.worked_minutes > 0 && (
              <WorkedChip>{minutesToHoursAndOrMinutes(shift.worked_minutes)}</WorkedChip>
            )}
            {renderPauseChip()}
          </ShiftLine>
        )}

        {display.clocking && anomaly.clocking && (anomaly.clocking.startdate || anomaly.clocking.enddate) && (
          <ShiftLine>
            <LineLabel>{t('COMPLIANCE.CLOCKING_LABEL')}</LineLabel>
            {anomaly.clocking.startdate && (
              <ShiftTime>{moment(anomaly.clocking.startdate).format('ddd DD/MM HH:mm')}</ShiftTime>
            )}
            {anomaly.clocking.enddate ? <ShiftSep>-</ShiftSep> : null}
            {anomaly.clocking.enddate ? (
              <ShiftTime>{moment(anomaly.clocking.enddate).format('HH:mm')}</ShiftTime>
            ) : null}
            {anomaly.clocking.worked_minutes > 0 && (
              <WorkedChip>{minutesToHoursAndOrMinutes(anomaly.clocking.worked_minutes)}</WorkedChip>
            )}
          </ShiftLine>
        )}

        {!shift && dimona && (
          <>
            <ShiftLine>
              {dimona.same_day && dimonaStart ? (
                <ShiftTime>{dimonaStart.format('ddd DD/MM')}</ShiftTime>
              ) : (
                <>
                  {dimonaStart && <ShiftTime>{dimonaStart.format('ddd DD/MM HH:mm')}</ShiftTime>}
                  {dimonaEnd ? <ShiftSep>-</ShiftSep> : null}
                  {dimonaEnd ? (
                    <ShiftTime>{dimonaEnd.format('ddd DD/MM HH:mm')}</ShiftTime>
                  ) : dimonaStart ? (
                    <PauseChip>{t('COMPLIANCE.DIMONA_ACTIVE')}</PauseChip>
                  ) : null}
                </>
              )}
            </ShiftLine>
            {dimona.worker_type && (
              <ShiftLine>
                <LineLabel>{t('COMPLIANCE.WORKER_TYPE')}</LineLabel>
                <ShiftTime>
                  {dimona.worker_type}
                  {dimona.worker_type === 'STU' && dimona.booked_hours
                    ? ` (${dimona.booked_hours}h)`
                    : ''}
                </ShiftTime>
              </ShiftLine>
            )}
            {dimona.dimona_period_id && (
              <ShiftLine>
                <LineLabel>{t('COMPLIANCE.DIMONA_PERIOD_ID')}</LineLabel>
                <ShiftTime>#{dimona.dimona_period_id}</ShiftTime>
              </ShiftLine>
            )}
          </>
        )}
      </Middle>

      <Right>
        {actionKey && onAction && (
          <Button
            type="primary"
            size="small"
            onClick={() => onAction(anomaly)}
            icon={SHIFT_NAV_ACTIONS.has(anomaly.suggested_action ?? '') ? <ExportOutlined /> : undefined}
          >
            {t(actionKey, '')}
          </Button>
        )}
      </Right>
    </Row>
  );
};

const Row = styled.div`
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
  background: #f9f9f9;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  transition: background-color 120ms ease, border-color 120ms ease;

  &[data-selected='true'] {
    background: ${colors.blueExtraLight};
    border-color: ${colors.blueLight};
  }
`;

const SelectColumn = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
`;

const Left = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;

const Middle = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  min-width: 0;
`;

const Right = styled.div`
  display: flex;
  justify-content: flex-end;
`;

const Title = styled.div`
  font-weight: 500;
  color: ${colors.blue};
`;

const Description = styled.div`
  font-size: 13px;
  color: ${colors.grey};
`;

const EmployeeName = styled.div`
  font-size: 12px;
  font-weight: 600;
  color: ${colors.grey};
  text-transform: uppercase;
  letter-spacing: 0.3px;
`;

const ShiftLine = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 13px;
  color: ${colors.blue};
`;

const ShiftTime = styled.span`
  font-weight: 500;
`;

const ShiftSep = styled.span`
  color: ${colors.grey};
`;

const PauseChip = styled.span`
  padding: 2px 8px;
  background: ${colors.blueExtraLight};
  color: ${colors.blue};
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
`;

const LineLabel = styled.span`
  font-size: 11px;
  font-weight: 600;
  color: ${colors.grey};
  text-transform: uppercase;
  letter-spacing: 0.3px;
  min-width: 72px;
`;

const WorkedChip = styled.span`
  padding: 2px 8px;
  background: ${colors.greenExtraLight};
  color: ${colors.green};
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
`;

export default AnomalyCard;
