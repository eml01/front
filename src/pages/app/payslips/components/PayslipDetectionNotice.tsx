import { InfoCircleOutlined, WarningOutlined } from '@ant-design/icons';
import { Alert, Tooltip } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { PayslipDetection, PayslipDetectionReason, PayslipFile } from '../types/payslips.types';

/**
 * A payslip the detection could not file used to sit silently in the pending queue, leaving the
 * client unsure whether to wait, fix the file, or type the information in. These two components
 * say what happened and what is expected of them.
 */

const REASON_KEYS: Record<PayslipDetectionReason, string> = {
  not_a_payslip: 'PAYSLIPS.DETECTION.NOT_A_PAYSLIP',
  several_employees_in_one_document: 'PAYSLIPS.DETECTION.SEVERAL_EMPLOYEES',
  identity_conflict: 'PAYSLIPS.DETECTION.IDENTITY_CONFLICT',
  no_information_detected: 'PAYSLIPS.DETECTION.NO_INFORMATION',
  no_matching_collaborator: 'PAYSLIPS.DETECTION.NO_MATCHING_COLLABORATOR',
  extraction_failed: 'PAYSLIPS.DETECTION.EXTRACTION_FAILED',
  extraction_timed_out: 'PAYSLIPS.DETECTION.EXTRACTION_TIMED_OUT',
};

export const getDetection = (payslip: PayslipFile): PayslipDetection | null => {
  const detection = payslip.validation_notes?.detection;
  if (detection?.needs_manual_input) return detection;
  // Older imports predate the reason being recorded, so fall back on the status itself.
  if (payslip.status === 'failed_extraction') {
    return { assigned: false, reason: 'extraction_failed', needs_manual_input: true, needs_manual_split: false };
  }
  return null;
};

export const needsAttention = (payslip: PayslipFile): boolean => getDetection(payslip) !== null;

/** Inline marker next to a fiche's status, explaining that one fiche. */
export const PayslipDetectionMarker: React.FC<{ payslip: PayslipFile }> = ({ payslip }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const detection = getDetection(payslip);
  if (!detection) return null;

  const reasonKey = detection.reason ? REASON_KEYS[detection.reason] : null;
  const explanation = reasonKey ? t(reasonKey) : t('PAYSLIPS.DETECTION.UNKNOWN');

  return (
    <Tooltip title={`${explanation} ${t('PAYSLIPS.DETECTION.ENTER_MANUALLY')}`}>
      <WarningOutlined style={{ color: '#faad14', marginLeft: 6 }} />
    </Tooltip>
  );
};

/** Banner above the list, summarising what the client has to take care of by hand. */
const PayslipDetectionNotice: React.FC<{ payslips: PayslipFile[] }> = ({ payslips }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });

  const affected = payslips.filter(needsAttention);
  if (affected.length === 0) return null;

  const detections = affected.map(getDetection).filter(Boolean) as PayslipDetection[];
  const reasons = Array.from(new Set(detections.map((d) => d.reason).filter(Boolean))) as PayslipDetectionReason[];
  const needsSplit = detections.some((d) => d.needs_manual_split);

  return (
    <Alert
      type="warning"
      showIcon
      icon={<InfoCircleOutlined />}
      style={{ marginBottom: 16 }}
      message={t('PAYSLIPS.DETECTION.TITLE', { count: affected.length })}
      description={
        <div>
          <p style={{ marginBottom: 8 }}>
            {needsSplit ? t('PAYSLIPS.DETECTION.SUMMARY_WITH_SPLIT') : t('PAYSLIPS.DETECTION.SUMMARY')}
          </p>
          <ul style={{ marginBottom: 8, paddingLeft: 18 }}>
            {reasons.map((reason) => (
              <li key={reason}>{t(REASON_KEYS[reason])}</li>
            ))}
          </ul>
          <p style={{ marginBottom: 0 }}>{t('PAYSLIPS.DETECTION.ENTER_MANUALLY')}</p>
        </div>
      }
    />
  );
};

export default PayslipDetectionNotice;
