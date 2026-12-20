import Icon from '@/components/icon/Icon';
import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import { EMPLOYMENT_TYPE_VALUES, EmploymentType } from '@/pages/app/team/recruitment/types';
import { AVAILABILITY_MOMENTS, AVAILABILITY_WEEKDAYS } from '@/pages/app/team/recruitment/utils/availability';
import colors from '@/styles/colors';
import { Select } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

export type CandidateFilterValue = {
  availabilityDays: string[];
  availabilityParts: string[];
  spokenLanguageIds: string[];
  employmentType?: EmploymentType;
};

export const EMPTY_CANDIDATE_FILTERS: CandidateFilterValue = {
  availabilityDays: [],
  availabilityParts: [],
  spokenLanguageIds: [],
};

// The availability select mixes both halves of the grid in one control: the
// parts of the day answer "who can do mornings", the weekdays "who can do
// Saturdays", and picking from both means the crossing of the two.
const DAY_PREFIX = 'day:';
const PART_PREFIX = 'part:';

type Props = {
  className?: string;
  value: CandidateFilterValue;
  onChange: (value: CandidateFilterValue) => void;
};

const CandidateFilters: React.FC<Props> = ({ className, value, onChange }) => {
  const { t } = useTranslation('recruitment');

  const availabilityValue = [
    ...value.availabilityParts.map((part) => `${PART_PREFIX}${part}`),
    ...value.availabilityDays.map((day) => `${DAY_PREFIX}${day}`),
  ];

  const onAvailabilityChange = (picked: string[]) =>
    onChange({
      ...value,
      availabilityParts: picked.filter((v) => v.startsWith(PART_PREFIX)).map((v) => v.slice(PART_PREFIX.length)),
      availabilityDays: picked.filter((v) => v.startsWith(DAY_PREFIX)).map((v) => v.slice(DAY_PREFIX.length)),
    });

  const availabilityOptions = [
    {
      label: t('FILTERS.AVAILABILITY_PARTS'),
      options: AVAILABILITY_MOMENTS.map((part) => ({
        value: `${PART_PREFIX}${part}`,
        label: `${t(`PUBLIC.MOMENTS.${part.toUpperCase()}`)} · ${t(`PUBLIC.MOMENT_HOURS.${part.toUpperCase()}`)}`,
      })),
    },
    {
      label: t('FILTERS.AVAILABILITY_DAYS'),
      options: AVAILABILITY_WEEKDAYS.map((day) => ({
        value: `${DAY_PREFIX}${day}`,
        label: t(`PUBLIC.DAYS.${day.toUpperCase()}`),
      })),
    },
  ];

  // The hint belongs under the options, not in a tooltip: a tooltip on the
  // select covers the very list it explains.
  const withHint = (menu: React.ReactElement, hint: string) => (
    <>
      {menu}
      <div className="filter-hint">{hint}</div>
    </>
  );

  return (
    <div className={className}>
      <Select
        className="filter-multi availability-filter"
        mode="multiple"
        allowClear
        maxTagCount="responsive"
        value={availabilityValue}
        placeholder={t('FILTERS.AVAILABILITY')}
        options={availabilityOptions}
        optionFilterProp="label"
        getPopupContainer={(trigger) => trigger}
        suffixIcon={<Icon icon={['fas', 'chevron-down']} />}
        dropdownRender={(menu) => withHint(menu, t('FILTERS.AVAILABILITY_HINT'))}
        onChange={onAvailabilityChange}
      />

      {/* Two languages mean both, not either: the point of the filter is
          finding the bilingual ones. */}
      <Select
        className="filter-multi languages-filter"
        mode="multiple"
        allowClear
        maxTagCount="responsive"
        value={value.spokenLanguageIds}
        placeholder={t('FILTERS.LANGUAGES')}
        options={CONTENT_LANGUAGES.map((l) => ({
          value: l.id,
          label: t(`LANGUAGES.${l.code.toUpperCase()}`),
        }))}
        optionFilterProp="label"
        getPopupContainer={(trigger) => trigger}
        suffixIcon={<Icon icon={['fas', 'chevron-down']} />}
        dropdownRender={(menu) => withHint(menu, t('FILTERS.LANGUAGES_HINT'))}
        onChange={(picked: string[]) => onChange({ ...value, spokenLanguageIds: picked })}
      />

      <Select
        className="filter-single employment-filter"
        allowClear
        value={value.employmentType}
        placeholder={t('FILTERS.EMPLOYMENT_TYPE')}
        options={EMPLOYMENT_TYPE_VALUES.map((type) => ({
          value: type,
          label: t(`EMPLOYMENT_TYPE.${type.toUpperCase()}`),
        }))}
        getPopupContainer={(trigger) => trigger}
        suffixIcon={<Icon icon={['fas', 'chevron-down']} />}
        onChange={(picked: EmploymentType | undefined) => onChange({ ...value, employmentType: picked })}
      />
    </div>
  );
};

const CandidateFiltersStyled = styled(CandidateFilters)`
  display: contents;

  .filter-multi,
  .filter-single {
    .ant-select-selector {
      min-height: 36px !important;
      background-color: #fff !important;
      border-radius: 8px !important;
      border: 1px solid ${colors.greyLight} !important;
    }

    .ant-select-selection-placeholder,
    .ant-select-selection-item {
      line-height: 32px !important;
      font-size: 13px;
    }
  }

  .filter-hint {
    padding: 8px 12px;
    border-top: 1px solid ${colors.greyLight};
    font-size: 11.5px;
    line-height: 1.35;
    color: ${colors.grey};
    white-space: normal;
  }

  .availability-filter {
    width: 210px;
  }

  .languages-filter {
    width: 180px;
  }

  .employment-filter {
    width: 170px;
  }
`;

export default CandidateFiltersStyled;
