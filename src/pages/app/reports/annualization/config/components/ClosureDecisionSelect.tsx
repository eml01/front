import { ClosureDecision, IAnnualizationClosureRow } from '@/types/annualization.model';
import { EuroOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, InputNumber, Select, Tag } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  closure: IAnnualizationClosureRow;
  onDecide: (closureId: string, decision: ClosureDecision, partialHours?: number) => void;
  disabled?: boolean;
}

const DECISION_OPTIONS: { value: ClosureDecision; icon: React.ReactNode; color: string }[] = [
  { value: 'pay_overtime', icon: <EuroOutlined />, color: 'green' },
  { value: 'carry_forward', icon: <span style={{ fontWeight: 700 }}>&#8594;</span>, color: 'blue' },
  { value: 'reset', icon: <ReloadOutlined />, color: 'default' },
  { value: 'partial_pay', icon: <EuroOutlined />, color: 'orange' },
];

const LEGACY_DECISION_MAP: Record<string, ClosureDecision> = {
  pay: 'pay_overtime',
  carry: 'carry_forward',
};

const DECISION_TAG_COLORS: Record<string, string> = {
  pay_overtime: 'green',
  carry_forward: 'blue',
  reset: 'default',
  partial_pay: 'orange',
  pending: 'default',
};

const ClosureDecisionSelect: React.FC<Props> = ({ className, closure, onDecide, disabled }) => {
  const { t } = useTranslation();
  const [partialHours, setPartialHours] = useState<number | undefined>(undefined);
  const [showPartialInput, setShowPartialInput] = useState(false);

  const decision = LEGACY_DECISION_MAP[closure.decision] || closure.decision;

  if (closure.status === 'validated' || closure.status === 'exported') {
    return (
      <Tag color={DECISION_TAG_COLORS[decision] || 'default'}>
        {t(`ANNUALIZATION.CLOSURE.DECISIONS.${decision}`)}
      </Tag>
    );
  }

  const handleChange = (value: ClosureDecision) => {
    if (value === 'partial_pay') {
      setShowPartialInput(true);
      return;
    }
    setShowPartialInput(false);
    setPartialHours(undefined);
    onDecide(closure.id, value);
  };

  const handlePartialConfirm = () => {
    if (partialHours != null && partialHours > 0) {
      onDecide(closure.id, 'partial_pay', partialHours);
      setShowPartialInput(false);
    }
  };

  return (
    <div className={className}>
      <Select
        value={decision === 'pending' ? undefined : decision}
        onChange={handleChange}
        style={{ width: '100%' }}
        placeholder={t('ANNUALIZATION.CLOSURE.DECISIONS.pending')}
        disabled={disabled}
      >
        {DECISION_OPTIONS.map((opt) => (
          <Select.Option key={opt.value} value={opt.value}>
            <span style={{ marginRight: 6 }}>{opt.icon}</span>
            {t(`ANNUALIZATION.CLOSURE.DECISIONS.${opt.value}`)}
          </Select.Option>
        ))}
      </Select>
      {showPartialInput && (
        <div className="partial-input">
          <InputNumber
            min={0}
            step={0.5}
            placeholder={t('ANNUALIZATION.CLOSURE.PARTIAL_HOURS_LABEL')}
            value={partialHours}
            onChange={(val) => setPartialHours(val ?? undefined)}
            style={{ width: 120 }}
          />
          <Button size="small" type="primary" onClick={handlePartialConfirm} disabled={!partialHours}>
            {t('ANNUALIZATION.CLOSURE.PARTIAL_CONFIRM')}
          </Button>
        </div>
      )}
    </div>
  );
};

export default styled(ClosureDecisionSelect)`
  .partial-input {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
  }
`;
