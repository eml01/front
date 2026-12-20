import colors from '@/styles/colors';
import { Select } from 'antd';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

export type AnomalyFamily = 'dimona' | 'contract' | 'clocking' | 'rest_pause';

export const FAMILY_RULES: Record<AnomalyFamily, string[]> = {
  dimona: ['DIMONA_MISSING', 'DIMONA_WITHOUT_SHIFT'],
  contract: ['CONTRACT_MISSING_OR_EXPIRED'],
  clocking: [
    'CLOCKING_MISSING',
    'CLOCKING_NOT_TERMINATED',
    'CLOCKING_OVERRUN',
    'CLOCKING_DEVIATION',
    'CLOCKING_NO_BREAK',
    'CLOCKING_MANUAL',
  ],
  rest_pause: ['REST_BETWEEN_SHIFTS', 'LEGAL_PAUSE_MISSING'],
};

export interface EmployeeOption {
  id: number;
  name: string;
}

interface Props {
  className?: string;
  employees: EmployeeOption[];
  selectedEmployees: number[];
  onChangeEmployees: (ids: number[]) => void;
  availableFamilies: AnomalyFamily[];
  selectedFamilies: AnomalyFamily[];
  onChangeFamilies: (families: AnomalyFamily[]) => void;
}

const FilterBar: React.FC<Props> = ({
  className,
  employees,
  selectedEmployees,
  onChangeEmployees,
  availableFamilies,
  selectedFamilies,
  onChangeFamilies,
}) => {
  const { t } = useTranslation();

  const employeeOptions = useMemo(
    () =>
      employees
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((e) => ({ label: e.name, value: e.id })),
    [employees],
  );

  const familyOptions = availableFamilies.map((f) => ({
    label: t(`COMPLIANCE.FAMILY.${f.toUpperCase()}`, f),
    value: f,
  }));

  return (
    <Container className={className}>
      <Field>
        <Label>{t('COMPLIANCE.FILTER_EMPLOYEE')}</Label>
        <Select
          mode="multiple"
          allowClear
          size="large"
          style={{ width: '100%' }}
          placeholder={t('COMPLIANCE.FILTER_EMPLOYEE_PH')}
          value={selectedEmployees}
          onChange={(v) => onChangeEmployees(v as number[])}
          options={employeeOptions}
          maxTagCount="responsive"
          filterOption={(input, option) =>
            (option?.label as string).toLowerCase().includes(input.toLowerCase())
          }
        />
      </Field>
      <Field>
        <Label>{t('COMPLIANCE.FILTER_TYPE')}</Label>
        <Select
          mode="multiple"
          allowClear
          size="large"
          style={{ width: '100%' }}
          placeholder={t('COMPLIANCE.FILTER_TYPE_PH')}
          value={selectedFamilies}
          onChange={(v) => onChangeFamilies(v as AnomalyFamily[])}
          options={familyOptions}
          maxTagCount="responsive"
        />
      </Field>
    </Container>
  );
};

const Container = styled.div`
  flex: 1;
  display: grid;
  grid-template-columns: minmax(260px, 1fr) minmax(220px, 1fr);
  gap: 16px;
  align-items: end;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
`;

const Label = styled.label`
  font-size: 11px;
  font-weight: 600;
  color: ${colors.grey};
  text-transform: uppercase;
  letter-spacing: 0.3px;
`;


export default FilterBar;
