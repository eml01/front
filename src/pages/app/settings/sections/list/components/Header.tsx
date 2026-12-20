import { Button, Input, Space, Tooltip } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  className?: string;
  disabled: boolean;
  createDisabled?: boolean;
  createDisabledTooltip?: string;
  onSearchChange: (e: React.ChangeEvent) => void;
  onCreate: () => void;
}

const Header: React.FC<Props> = ({
  className,
  disabled,
  createDisabled,
  createDisabledTooltip,
  onSearchChange,
  onCreate,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: true });
  return (
    <header className={className}>
      <div className="left">
        <Space>
          <Input
            disabled={disabled}
            allowClear
            placeholder={t('GLOBAL.SEARCH')}
            suffix={<i className="icon-search"></i>}
            width={190}
            onChange={onSearchChange}
          />
        </Space>
      </div>
      <div className="right">
        <div className="actions">
          <Tooltip title={createDisabled ? createDisabledTooltip : undefined}>
            <Button type="primary" disabled={createDisabled} onClick={onCreate}>
              {t('GLOBAL.NEW')}
            </Button>
          </Tooltip>
        </div>
      </div>
    </header>
  );
};

export default Header;
