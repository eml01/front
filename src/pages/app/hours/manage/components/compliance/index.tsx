import colors from '@/styles/colors';
import { minutesToHoursAndOrMinutes } from '@/utils';
import { SafetyOutlined } from '@ant-design/icons';
import { Button, message, Modal, Tooltip } from 'antd';
import moment, { Moment } from 'moment';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { ComplianceDrawer, EditClockingModal } from './components';
import { useCancelDimona, useComplianceCheck, useComplianceLastScore, useFixLegalPause } from './hooks';
import { IComplianceAnomaly } from './types';

const scoreColor = (score: number): string => {
  if (score >= 85) return colors.green;
  if (score >= 60) return colors.orange;
  return colors.redDark;
};

interface Props {
  className?: string;
  startDate: Moment | null;
  endDate: Moment | null;
  departmentId?: number | null;
  sectionId?: number;
  disabled?: boolean;
  onOpenShift?: (shiftId: number, shiftStart?: string | null) => void;
}

const ComplianceButton: React.FC<Props> = ({
  className,
  startDate,
  endDate,
  departmentId,
  sectionId,
  disabled,
  onOpenShift,
}) => {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const { runCheck, report, loading, reset } = useComplianceCheck();
  const { fix: fixLegalPause } = useFixLegalPause();
  const { cancel: cancelDimonaFn } = useCancelDimona();
  // The planning stores endDate as the exclusive midnight of the NEXT day
  // (e.g. day view of 13/04 -> end = 14/04 00:00). Normalise to the inclusive
  // last day for the compliance API, otherwise day-view checks two days
  // and week-view checks 8.
  const startStr = startDate ? startDate.format('YYYY-MM-DD') : null;
  const normaliseEnd = (d: Moment): string => {
    if (d.hour() === 0 && d.minute() === 0 && d.second() === 0) {
      return d.clone().subtract(1, 'day').format('YYYY-MM-DD');
    }
    return d.format('YYYY-MM-DD');
  };
  const endStr = endDate ? normaliseEnd(endDate) : null;
  const { lastScore, refetch: refetchLastScore } = useComplianceLastScore(
    departmentId ?? null,
    startStr,
    endStr,
    sectionId,
  );
  const [editingAnomaly, setEditingAnomaly] = useState<IComplianceAnomaly | null>(null);

  // Drop the in-memory report whenever the scope (period/department/section)
  // changes so the button never shows a stale score from a previous week.
  useEffect(() => {
    reset();
  }, [departmentId, sectionId, startStr, endStr, reset]);

  const triggerCheck = useCallback(async () => {
    if (!startDate || !endDate) return;
    try {
      await runCheck({
        start_date: startDate.format('YYYY-MM-DD'),
        end_date: normaliseEnd(endDate),
        ...(sectionId !== undefined ? { sectionId } : {}),
      });
      // Backend has persisted the new score: sync the cached badge.
      refetchLastScore();
    } catch (e) {
      // onError in useComplianceCheck already surfaced the error via handleError.
      // Swallow here to avoid an unhandled promise rejection bubbling up.
    }
  }, [startDate, endDate, sectionId, runCheck, refetchLastScore]);

  const onOpen = async () => {
    setVisible(true);
    await triggerCheck();
  };

  const onClose = () => {
    setVisible(false);
    // Keep the last report cached so the button shows the score until the
    // user reloads the page or clicks Relancer.
  };

  const onAction = useCallback(
    async (anomaly: IComplianceAnomaly) => {
      const shiftId =
        anomaly.entity_type === 'shift' && anomaly.entity_id
          ? anomaly.entity_id
          : ((anomaly.params?.shift_id as number | undefined) ?? anomaly.shift?.id ?? null);

      switch (anomaly.suggested_action) {
        case 'fix_legal_pause': {
          if (!shiftId) return;
          const required = Number(anomaly.params?.required_pause_min ?? 30);
          const existing = Number(anomaly.params?.total_pause_min ?? 0);
          const toAdd = Math.max(0, required - existing);
          const msg =
            existing > 0
              ? t('COMPLIANCE.FIX_PAUSE_CONFIRM_ADJUST', {
                  required: minutesToHoursAndOrMinutes(required),
                  added: minutesToHoursAndOrMinutes(toAdd),
                })
              : t('COMPLIANCE.FIX_PAUSE_CONFIRM_NEW', {
                  added: minutesToHoursAndOrMinutes(toAdd),
                });
          Modal.confirm({
            title: t('COMPLIANCE.FIX_PAUSE_TITLE'),
            content: msg,
            okText: t('COMPLIANCE.CONFIRM'),
            cancelText: t('COMPLIANCE.CANCEL'),
            onOk: async () => {
              try {
                const res = await fixLegalPause(shiftId);
                if (res.created) {
                  message.success(t('COMPLIANCE.FIX_PAUSE_SUCCESS', { minutes: res.added_minutes ?? 0 }));
                  await triggerCheck();
                } else {
                  message.info(t('COMPLIANCE.FIX_PAUSE_ALREADY'));
                }
              } catch (e) {
                // handled in hook
              }
            },
          });
          return;
        }
        case 'review_clocking':
        case 'close_clocking': {
          if (anomaly.clocking?.id) {
            setEditingAnomaly(anomaly);
          } else if (shiftId && onOpenShift) {
            onOpenShift(shiftId, anomaly.shift?.startdate ?? null);
          }
          return;
        }
        case 'cancel_dimona': {
          const dimonaId = anomaly.dimona?.id ?? null;
          if (!dimonaId) return;
          const dimonaStart = anomaly.dimona?.period_start
            ? moment(anomaly.dimona.period_start)
            : null;
          const isPast = dimonaStart ? dimonaStart.isBefore(moment().startOf('day')) : false;
          const baseContent = t('COMPLIANCE.CANCEL_DIMONA_CONFIRM', {
            defaultValue: 'Etes-vous sur de vouloir annuler cette Dimona ?',
          });
          const pastWarning = isPast
            ? '\n\n' +
              t('COMPLIANCE.CANCEL_DIMONA_PAST_WARNING', {
                defaultValue:
                  "Attention : une Dimona ne peut normalement pas etre annulee apres le jour meme. En confirmant, vous en prenez la responsabilite.",
              })
            : '';
          Modal.confirm({
            title: t('COMPLIANCE.CANCEL_DIMONA_TITLE', { defaultValue: 'Annuler la Dimona' }),
            content: baseContent + pastWarning,
            okText: t('COMPLIANCE.CONFIRM'),
            cancelText: t('COMPLIANCE.CANCEL'),
            okButtonProps: { danger: true },
            onOk: async () => {
              try {
                await cancelDimonaFn(dimonaId);
                message.success(
                  t('COMPLIANCE.CANCEL_DIMONA_SUCCESS', { defaultValue: 'Dimona annulee' }),
                );
                await triggerCheck();
              } catch (e) {
                // handled in hook
              }
            },
          });
          return;
        }
        case 'open_shift':
        case 'create_clocking':
        case 'send_dimona':
        case 'create_contract':
        case 'open_contract': {
          if (shiftId && onOpenShift) {
            onOpenShift(shiftId, anomaly.shift?.startdate ?? anomaly.shift_date ?? null);
          }
          return;
        }
        default:
          return;
      }
    },
    [cancelDimonaFn, fixLegalPause, onOpenShift, t, triggerCheck],
  );

  // Score to display on the button: prefer the in-memory report (just-run),
  // fall back to the persisted last score loaded on mount.
  const displayScore = report?.score ?? lastScore?.score ?? null;
  const hasScore = displayScore !== null;
  const color = hasScore ? scoreColor(displayScore as number) : undefined;

  const button = hasScore ? (
    <ScoredButton
      className={className}
      onClick={onOpen}
      disabled={disabled || !startDate || !endDate}
      style={{ color, borderColor: color }}
    >
      <SafetyOutlined style={{ color }} />
      <ScoreValue style={{ color }}>{displayScore}</ScoreValue>
    </ScoredButton>
  ) : (
    <StandardButton
      className={className}
      onClick={onOpen}
      disabled={disabled || !startDate || !endDate}
      icon={<SafetyOutlined />}
    >
      {t('COMPLIANCE.BUTTON')}
    </StandardButton>
  );

  return (
    <>
      <Tooltip title={t('COMPLIANCE.TOOLTIP')}>{button}</Tooltip>
      <ComplianceDrawer
        visible={visible}
        onClose={onClose}
        loading={loading}
        report={report}
        onRefresh={triggerCheck}
        onAction={onAction}
      />
      <EditClockingModal
        visible={!!editingAnomaly}
        anomaly={editingAnomaly}
        onClose={() => setEditingAnomaly(null)}
        onSaved={triggerCheck}
      />
    </>
  );
};

const StandardButton = styled(Button)`
  border-radius: 8px;
  margin-right: 5px;
`;

const ScoredButton = styled(Button)`
  border-radius: 8px;
  margin-right: 5px;
  display: inline-flex;
  align-items: center;
  gap: 0;
  font-weight: 600;
`;

const ScoreValue = styled.span`
  font-weight: 700;
`;

export default ComplianceButton;
