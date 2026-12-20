import React, { FC } from 'react';
import colors from '@/styles/colors';
import { Checkbox, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';

type DirectDownloadProps = {
  checked: boolean;
  disabled: boolean;
  onChangeDirectDownload: (newChecked: boolean) => void;
};

export const DirectDownload: FC<DirectDownloadProps> = ({ disabled, checked, onChangeDirectDownload }) => {
  const { t } = useTranslation();
  return (
    <div>
      <Checkbox
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChangeDirectDownload(e.target.checked)}
        style={{ color: colors.green, fontSize: 14, fontWeight: 'bold' }}
      >
        {t('schedule.print.direct-download')}
      </Checkbox>
      <Tooltip title={t('schedule.print.direct-download-tooltip')}>
        <span className={'question-mark-wrapper'}>
          <i className={'icon-help'} />
        </span>
      </Tooltip>
    </div>
  );
};
