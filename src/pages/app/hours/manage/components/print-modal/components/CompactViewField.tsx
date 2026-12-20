import React, { FC } from 'react';
import { Checkbox, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';

type CompactViewFieldProps = {
  checked: boolean;
  onChange: (newChecked: boolean) => void;
};

export const CompactViewField: FC<CompactViewFieldProps> = ({ checked, onChange }) => {
  const { t } = useTranslation();

  return (
    <div className={'compact-view-wrapper'}>
      <Checkbox checked={checked} onChange={(e) => onChange(e.target.checked)}>
        {t('schedule.print.compact-view')}
      </Checkbox>
      <Tooltip title={t('schedule.print.compact-view-tooltip')}>
        <span className={'question-mark-wrapper'}>
          <i className={'icon-help'} />
        </span>
      </Tooltip>
    </div>
  );
};
