import { useAuthState } from '@/hooks/use-auth-state';
import colors from '@/styles/colors';
import { minutesToHoursAndOrMinutes } from '@/utils';
import { CheckCircleFilled, MinusCircleOutlined, PlusOutlined, WarningFilled } from '@ant-design/icons';
import { Button, DatePicker, message, Modal } from 'antd';
import moment, { Moment } from 'moment';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useDismissAnomalies, usePatchClocking } from '../hooks';
import { IComplianceAnomaly } from '../types';

interface Props {
  visible: boolean;
  anomaly: IComplianceAnomaly | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

interface LocalBreak {
  key: string;
  start: Moment | null;
  end: Moment | null;
}

const TOLERANCE_PCT = 0.2;

const EditClockingModal: React.FC<Props> = ({ visible, anomaly, onClose, onSaved }) => {
  const { t } = useTranslation();
  const { userDetails } = useAuthState();
  const { patch, loading } = usePatchClocking();
  const { dismiss, loading: dismissing } = useDismissAnomalies();

  const clocking = anomaly?.clocking ?? null;
  const shift = anomaly?.shift ?? null;

  const [start, setStart] = useState<Moment | null>(null);
  const [end, setEnd] = useState<Moment | null>(null);
  const [breaks, setBreaks] = useState<LocalBreak[]>([]);

  useEffect(() => {
    if (!visible) return;
    setStart(clocking?.startdate ? moment(clocking.startdate) : null);
    setEnd(clocking?.enddate ? moment(clocking.enddate) : null);
    setBreaks(
      (clocking?.breaks ?? []).map((b, idx) => ({
        key: `existing-${b.id}-${idx}`,
        start: b.startdate ? moment(b.startdate) : null,
        end: b.enddate ? moment(b.enddate) : null,
      })),
    );
  }, [visible, clocking?.startdate, clocking?.enddate, clocking?.breaks]);

  const plannedMinutes = shift?.total_minutes ?? 0;
  const originalWorked = clocking?.worked_minutes ?? 0;

  const localBreakMinutes = useMemo(
    () =>
      breaks.reduce((acc, b) => {
        if (b.start && b.end) return acc + Math.max(0, b.end.diff(b.start, 'minutes'));
        return acc;
      }, 0),
    [breaks],
  );

  const editedTotal = useMemo(() => {
    if (!start || !end) return 0;
    return Math.max(0, end.diff(start, 'minutes'));
  }, [start, end]);
  // Reuse whatever policy applied to the original (paid vs unpaid breaks)
  const unpaidPolicy = clocking && clocking.break_minutes > 0 ? clocking.unpaid_break_minutes / clocking.break_minutes : 0;
  const editedWorked = Math.max(0, editedTotal - Math.round(localBreakMinutes * unpaidPolicy));

  const isValid = useMemo(() => {
    if (plannedMinutes <= 0) return true;
    const deviation = Math.abs(editedWorked - plannedMinutes) / plannedMinutes;
    return deviation <= TOLERANCE_PCT;
  }, [editedWorked, plannedMinutes]);

  const addBreak = () =>
    setBreaks((prev) => [...prev, { key: `new-${Date.now()}-${prev.length}`, start: null, end: null }]);

  const removeBreak = (key: string) => setBreaks((prev) => prev.filter((b) => b.key !== key));

  const updateBreak = (key: string, patchBr: Partial<Pick<LocalBreak, 'start' | 'end'>>) =>
    setBreaks((prev) => prev.map((b) => (b.key === key ? { ...b, ...patchBr } : b)));

  const onOk = async () => {
    if (!clocking?.id || !start || !end) return;
    const pausesPayload = breaks
      .filter((b) => b.start)
      .map((b) => ({
        start: Math.floor(b.start!.valueOf() / 1000),
        end: b.end ? Math.floor(b.end.valueOf() / 1000) : undefined,
      }));
    const editor =
      userDetails?.userName?.trim() ||
      [userDetails?.firstname, userDetails?.lastname].filter(Boolean).join(' ').trim() ||
      userDetails?.email ||
      'unknown user';
    try {
      await patch({
        id: clocking.id,
        start: Math.floor(start.valueOf() / 1000),
        end: Math.floor(end.valueOf() / 1000),
        pauses: pausesPayload,
        modifyComment: `Compliance Modification by ${editor}`,
      });
      message.success(t('COMPLIANCE.CLOCKING_SAVED'));
      onClose();
      await onSaved();
    } catch (e) {
      // handled in hook
    }
  };

  const onDismissAndClose = async () => {
    if (!anomaly) return;
    try {
      await dismiss([
        {
          code: anomaly.code,
          entity_type: anomaly.entity_type ?? 'clocking',
          entity_id: anomaly.entity_id ?? 0,
          ressource_record_id: anomaly.ressource_record_id ?? undefined,
        },
      ]);
      message.success(t('COMPLIANCE.DISMISS_SUCCESS', { count: 1 }));
      onClose();
      await onSaved();
    } catch (e) {
      // handled in hook
    }
  };

  const footer = (
    <FooterRow>
      {anomaly && (
        <Button danger onClick={onDismissAndClose} loading={dismissing} disabled={loading}>
          {t('COMPLIANCE.DISMISS_SELECTED')}
        </Button>
      )}
      <FooterActions>
        <Button onClick={onClose} disabled={loading || dismissing}>
          {t('COMPLIANCE.CANCEL')}
        </Button>
        <Button
          type="primary"
          onClick={onOk}
          loading={loading}
          disabled={!clocking?.id || !start || !end || dismissing}
        >
          {t('COMPLIANCE.SAVE')}
        </Button>
      </FooterActions>
    </FooterRow>
  );

  return (
    <Modal
      title={t('COMPLIANCE.EDIT_CLOCKING_TITLE')}
      visible={visible}
      onCancel={onClose}
      footer={footer}
      width={640}
    >
      {anomaly?.ressource_name && <EmployeeHeader>{capitalize(anomaly.ressource_name)}</EmployeeHeader>}

      {shift && (
        <Section>
          <Label>{t('COMPLIANCE.SHIFT_LABEL')}</Label>
          <Value>
            {shift.startdate ? capitalize(moment(shift.startdate).format('dddd DD/MM HH:mm')) : '-'}
            {' - '}
            {shift.enddate ? moment(shift.enddate).format('HH:mm') : '-'}
            <Chip>{minutesToHoursAndOrMinutes(plannedMinutes)}</Chip>
          </Value>
        </Section>
      )}

      <Divider />

      <Section>
        <Label>{t('COMPLIANCE.CLOCKING_START')}</Label>
        <DatePicker
          showTime={{ format: 'HH:mm' }}
          format="dddd DD/MM/YYYY HH:mm"
          value={start}
          onChange={(v) => setStart(v)}
          style={{ width: '100%' }}
        />
      </Section>

      <Section>
        <Label>{t('COMPLIANCE.CLOCKING_END')}</Label>
        <DatePicker
          showTime={{ format: 'HH:mm' }}
          format="dddd DD/MM/YYYY HH:mm"
          value={end}
          onChange={(v) => setEnd(v)}
          style={{ width: '100%' }}
        />
      </Section>

      <Section>
        <Label>{t('COMPLIANCE.PAUSES')}</Label>
        {breaks.map((b) => (
          <BreakRow key={b.key}>
            <DatePicker
              showTime={{ format: 'HH:mm' }}
              format="DD/MM/YYYY HH:mm"
              value={b.start}
              onChange={(v) => updateBreak(b.key, { start: v })}
              placeholder={t('COMPLIANCE.CLOCKING_START')}
              style={{ flex: 1 }}
            />
            <span>-</span>
            <DatePicker
              showTime={{ format: 'HH:mm' }}
              format="DD/MM/YYYY HH:mm"
              value={b.end}
              onChange={(v) => updateBreak(b.key, { end: v })}
              placeholder={t('COMPLIANCE.CLOCKING_END')}
              style={{ flex: 1 }}
            />
            <Button
              type="text"
              icon={<MinusCircleOutlined />}
              onClick={() => removeBreak(b.key)}
              aria-label={t('COMPLIANCE.REMOVE_PAUSE')}
            />
          </BreakRow>
        ))}
        <Button icon={<PlusOutlined />} onClick={addBreak} type="dashed" block>
          {t('COMPLIANCE.ADD_PAUSE')}
        </Button>
      </Section>

      <Metrics>
        <Metric>
          <MetricLabel>{t('COMPLIANCE.WORKED_ORIGINAL')}</MetricLabel>
          <MetricValue>{minutesToHoursAndOrMinutes(originalWorked)}</MetricValue>
        </Metric>
        <Metric>
          <MetricLabel>{t('COMPLIANCE.WORKED_EDITED')}</MetricLabel>
          <MetricValue style={{ color: isValid ? colors.green : colors.orange }}>
            {minutesToHoursAndOrMinutes(editedWorked)}
          </MetricValue>
        </Metric>
        <Metric>
          <MetricLabel>{t('COMPLIANCE.PLANNED')}</MetricLabel>
          <MetricValue>{minutesToHoursAndOrMinutes(plannedMinutes)}</MetricValue>
        </Metric>
        <Metric>
          <MetricLabel>{t('COMPLIANCE.VALIDITY')}</MetricLabel>
          <MetricValue>
            {isValid ? (
              <Ok>
                <CheckCircleFilled /> {t('COMPLIANCE.OK')}
              </Ok>
            ) : (
              <NotOk>
                <WarningFilled /> {t('COMPLIANCE.DEVIATION')}
              </NotOk>
            )}
          </MetricValue>
        </Metric>
      </Metrics>
    </Modal>
  );
};

const EmployeeHeader = styled.div`
  font-size: 18px;
  font-weight: 600;
  color: ${colors.blue};
  margin-bottom: 16px;
`;

const capitalize = (value: string): string =>
  value ? value.replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()) : value;

const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
`;

const Label = styled.span`
  font-size: 11px;
  font-weight: 600;
  color: ${colors.grey};
  text-transform: uppercase;
  letter-spacing: 0.3px;
`;

const Value = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: ${colors.blue};
`;

const Chip = styled.span`
  padding: 2px 8px;
  background: ${colors.greenExtraLight};
  color: ${colors.green};
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
`;

const Divider = styled.hr`
  border: none;
  border-top: 1px solid ${colors.greyLight};
  margin: 12px 0 14px;
`;

const BreakRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
`;

const Metrics = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  padding: 12px;
  background: ${colors.greyLight};
  border-radius: 8px;
  margin-top: 8px;
`;

const Metric = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const MetricLabel = styled.span`
  font-size: 11px;
  color: ${colors.grey};
  text-transform: uppercase;
`;

const MetricValue = styled.span`
  font-size: 14px;
  font-weight: 600;
`;

const Ok = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: ${colors.green};
`;

const NotOk = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: ${colors.orange};
`;

const FooterRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const FooterActions = styled.div`
  display: flex;
  gap: 8px;
`;

export default EditClockingModal;
