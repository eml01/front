import { useAppState } from '@/hooks/use-app-state';
import { IDepartmentSettings } from '@/types/department-settings.model';
import { Select } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type PauseDeduction = 'start' | 'end';

interface Props {
  className?: string;
  currentSettings?: IDepartmentSettings;
  updateCurrentSettings?: (settings: IDepartmentSettings) => Promise<boolean>;
}

/**
 * Lets the department choose whether the unpaid break is deducted from the
 * START or the END of a shift when building timesheets / HR exports.
 *
 * Mirrors the legacy (V1) hr-rules toggle. The value is persisted on
 * `general.hr_pause_deduction` (enum start|end, default end), which the V2
 * rule evaluator already consumes server-side (RuleApplicationWindow shrinks
 * the shift bounds accordingly before intersecting condition windows).
 */
const BreakDeductionSection: React.FC<Props> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation();
  const { hrPartners } = useAppState();
  const [value, setValue] = useState<PauseDeduction>('end');
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    setValue((currentSettings?.general?.hr_pause_deduction as PauseDeduction) ?? 'end');
  }, [currentSettings]);

  const onChange = (next: PauseDeduction) => {
    setValue(next);
    if (!updateCurrentSettings) return;
    setSaving(true);
    updateCurrentSettings({
      general: { ...currentSettings?.general, hr_pause_deduction: next },
    } as IDepartmentSettings)
      .then(() => setSaving(false))
      .catch(() => setSaving(false));
  };

  // Break deduction only matters when shifts are exported to a social
  // secretariat / HR partner, same gate as the legacy hr-rules page.
  if (hrPartners.length === 0) {
    return null;
  }

  return (
    <section className={className}>
      <h3 className="section-title">{t('SETTINGS.HR.HR_RULES.BREAK_DEDUCTION.LABEL', 'Break deduction')}</h3>
      <p className="section-description">
        {t(
          'SETTINGS.HR.HR_RULES.BREAK_DEDUCTION.DESCRIPTION',
          'Choose whether the unpaid break is removed from the start or the end of the worked time.',
        )}
      </p>

      <Select<PauseDeduction> value={value} onChange={onChange} loading={saving} className="deduction-select">
        <Select.Option value="start">{t('SETTINGS.ACCOUNT.HR_RULES.ON_START_HOUR', 'On the start time')}</Select.Option>
        <Select.Option value="end">{t('SETTINGS.ACCOUNT.HR_RULES.ON_END_HOUR', 'On the end time')}</Select.Option>
      </Select>
    </section>
  );
};

export default styled(BreakDeductionSection)`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 20px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;

  .section-title {
    margin: 0;
    font-weight: 600;
  }

  .section-description {
    color: #888;
    margin: 0 0 10px 0;
    max-width: 720px;
  }

  .deduction-select {
    max-width: 320px;
  }
`;
