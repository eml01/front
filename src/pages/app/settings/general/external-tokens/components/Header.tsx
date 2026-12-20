import React from 'react';
import Icon from '@/components/icon/Icon';
import { Input, Space } from 'antd';
import { useTranslation } from 'react-i18next';

type HeaderProps = {
  className?: string;
  disabled: boolean;
  onSearchChange: (e: React.ChangeEvent) => void;
}

const Header: React.FC<HeaderProps> = ({ className, disabled, onSearchChange }) => {
  const { t } = useTranslation();
  return (
    <header className={className}>
      <div className="left">
        <Space>
          <Input
            disabled={disabled}
            allowClear
            placeholder={t('GLOBAL.SEARCH')}
            suffix={<Icon icon={['fas', 'magnifying-glass']} />}
            width={190}
            onChange={onSearchChange}
          />
        </Space>
      </div>
    </header>
  );
};

export default Header;
