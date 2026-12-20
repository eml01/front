import { Checkbox, DatePicker, InputNumber, Radio, Select } from 'antd';
import moment, { Moment } from 'moment';
import React from 'react';
import styled from 'styled-components';

export type MigrationSegment = 'large' | 'mid' | 'small';

export interface ScheduleMigrationValue {
  date: string | null;
  segment: MigrationSegment | null;
  recipients: string[];
  sendEmail: boolean;
  /** "Current rate" (€/mois) affiché au client dans le mail. Pré-rempli avec le montant calculé, éditable pour override. null = utiliser le montant calculé. */
  currentRateOverride: number | null;
}

interface Props {
  value: ScheduleMigrationValue;
  onChange: (next: ScheduleMigrationValue) => void;
  defaultEmail?: string | null;
  showDate?: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ScheduleMigrationForm: React.FC<Props> = ({ value, onChange, defaultEmail, showDate = true }) => {
  const handleDateChange = (_d: Moment | null, dateString: string | string[]) => {
    onChange({ ...value, date: (typeof dateString === 'string' ? dateString : dateString[0]) || null });
  };

  const handleSegment = (segment: MigrationSegment) => {
    onChange({ ...value, segment });
  };

  const handleRecipients = (next: string[]) => {
    const cleaned = Array.from(new Set(next.map((r) => r.trim()).filter((r) => EMAIL_REGEX.test(r))));
    onChange({ ...value, recipients: cleaned });
  };

  const handleSendEmail = (sendEmail: boolean) => {
    onChange({ ...value, sendEmail });
  };

  const handleCurrentRateOverride = (currentRateOverride: number | null) => {
    onChange({ ...value, currentRateOverride });
  };

  return (
    <Wrap>
      {showDate && (
        <Field>
          <Label>Date de bascule</Label>
          <DatePicker
            value={value.date ? moment(value.date) : null}
            onChange={handleDateChange}
            disabledDate={(current) => !!current && current.isBefore(moment().startOf('day'))}
            style={{ width: '100%' }}
            placeholder="Date de passage"
          />
          <Hint>À partir de cette date, le client sera facturé sur le nouveau pricing.</Hint>
        </Field>
      )}

      <Field>
        <Checkbox checked={value.sendEmail} onChange={(e) => handleSendEmail(e.target.checked)}>
          Envoyer l'email au client
        </Checkbox>
        <Hint>Si décoché, la bascule est planifiée en silence : aucun mail J-30 / J-3 / J-1 n'est envoyé.</Hint>
      </Field>

      <Field>
        <Label>Type de client</Label>
        <Radio.Group
          value={value.segment}
          onChange={(e) => handleSegment(e.target.value)}
          buttonStyle="solid"
          style={{ width: '100%' }}
          disabled={!value.sendEmail}
        >
          <Radio.Button value="large">Grand compte</Radio.Button>
          <Radio.Button value="mid">Mid-market</Radio.Button>
          <Radio.Button value="small">Petit compte</Radio.Button>
        </Radio.Group>
        <Hint>Détermine le ton du mail J-30 envoyé au client.</Hint>
      </Field>

      <Field>
        <Label>Destinataires</Label>
        <Select
          mode="tags"
          value={value.recipients}
          onChange={handleRecipients}
          tokenSeparators={[',', ' ', ';']}
          style={{ width: '100%' }}
          placeholder={defaultEmail ?? 'adresse@exemple.com'}
          disabled={!value.sendEmail}
        />
        <Hint>
          Les rappels J-30, J-3 et J-1 seront envoyés à ces adresses. Par défaut : email du compte + email de
          facturation.
        </Hint>
      </Field>

      <Field>
        <Label>Montant actuel affiché (current rate)</Label>
        <InputNumber
          value={value.currentRateOverride}
          onChange={(v) => handleCurrentRateOverride(v == null ? null : Number(v))}
          min={0}
          step={1}
          precision={2}
          decimalSeparator=","
          addonAfter="€ /mois"
          style={{ width: '100%' }}
          disabled={!value.sendEmail}
          placeholder="Montant actuel calculé"
        />
        <Hint>
          Pré-rempli avec le montant actuel calculé, affiché comme « current rate » dans le mail. Modifiez-le si le
          montant calculé est incorrect. Le nouveau prix (new rate) n'est pas affecté.
        </Hint>
      </Field>
    </Wrap>
  );
};

export default ScheduleMigrationForm;

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const Label = styled.div`
  font-weight: 600;
  font-size: 13px;
  color: #262626;
`;

const Hint = styled.div`
  font-size: 12px;
  color: #8c8c8c;
`;
