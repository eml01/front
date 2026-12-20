import colors from '@/styles/colors';
import React, { FC } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { EbloxContractDefaults, EbloxOption, EbloxSettingsMeta } from '../types';

const FIELDS: Record<keyof EbloxContractDefaults, keyof EbloxSettingsMeta | null> = {
  contractType: 'contractTypes',
  employmentContract: 'employmentContracts',
  taxRegime: 'taxRegimes',
  taxReductionReason: 'taxReductionReasons',
  socialSecurityRegime: 'socialSecurityRegimes',
  socialSecurityReductionReason: 'socialSecurityReductionReasons',
  workSchemeCode: 'workSchemeCodes',
  workScheduleNumber: null,
  departureReason: 'departureReasons',
  departureReasonUnderTwoMonths: 'departureReasons',
  groupNumber: null,
  groupNumberUnder18: null,
  salaryLevel: null,
  jointCommittee302Category: null,
  quickCategory: null,
  employmentEndReason: null,
  agreementType: null,
  companyFunctionNumber: null,
};

const FIELD_ENTRIES = Object.entries(FIELDS) as [keyof EbloxContractDefaults, keyof EbloxSettingsMeta | null][];

const codeLabel = (code: string, options: EbloxOption[]) => {
  const label = options.find((option) => option.id === code)?.label;

  return label ? `${label} (${code})` : code;
};

export const hasContractDefaults = (defaults: EbloxContractDefaults) =>
  FIELD_ENTRIES.some(([field]) => defaults[field] !== null);

type ContractDefaultsProps = {
  title: string;
  defaults: EbloxContractDefaults;
  meta: EbloxSettingsMeta;
  className?: string;
};

const ContractDefaults: FC<ContractDefaultsProps> = ({ title, defaults, meta, className }) => {
  const { t } = useTranslation();

  const rows = FIELD_ENTRIES.flatMap(([field, metaKey]) => {
    const value = defaults[field];

    if (value === null) {
      return [];
    }

    return [{ field, value: metaKey ? codeLabel(value, meta[metaKey]) : value }];
  });

  return (
    <div className={className}>
      <p className="statute">{title}</p>
      <dl>
        {rows.map(({ field, value }) => (
          <div className="row" key={field}>
            <dt>{t(`settings.eblox.contract-defaults.fields.${field}`)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

const ContractDefaultsStyled = styled(ContractDefaults)`
  flex: 1;
  min-width: 260px;

  .statute {
    margin: 0 0 5px;
    font-weight: 500;
  }

  dl {
    margin: 0;
  }

  .row {
    display: flex;
    justify-content: space-between;
    gap: 15px;
    padding: 6px 0;
    border-bottom: 1px solid ${colors.blueLight};

    &:last-child {
      border-bottom: none;
    }
  }

  dt {
    color: ${colors.grey};
  }

  dd {
    margin: 0;
    text-align: right;
  }
`;

export default ContractDefaultsStyled;
