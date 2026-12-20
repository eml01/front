import React from 'react';
import { Button, Select, Space } from 'antd';
import { useTranslation } from 'react-i18next';
import { MessageStatusFilter, V4Message } from '../types';

const { Option } = Select;

interface Props {
  className?: string;
  disabled?: boolean;
  status: MessageStatusFilter;
  onStatusChange: (status: MessageStatusFilter) => void;
  setActiveMessage: React.Dispatch<React.SetStateAction<V4Message | null>>;
}

const Header: React.FC<Props> = ({ className, disabled, status, onStatusChange, setActiveMessage }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });

  return (
    <header className={className}>
      <div className="left">
        <Space>
          <h2>{t('GLOBAL.MESSAGES')}</h2>
        </Space>
      </div>
      <div className="right">
        <div className="actions">
          <Space>
            <Select
              style={{ width: 130 }}
              value={status ?? 'ALL'}
              onChange={(value) => onStatusChange(value === 'ALL' ? undefined : (value as MessageStatusFilter))}
              disabled={disabled}
            >
              <Option value="ALL">{t('GLOBAL.ALL')}</Option>
              <Option value="SCHEDULED">{t('GLOBAL.PLANNED')}</Option>
              <Option value="SENT">{t('GLOBAL.SENT')}</Option>
            </Select>
            <Button type="primary" style={{ width: '160px' }} onClick={() => setActiveMessage({ type: 'CUSTOM' })}>
              {t('GLOBAL.ADD')}
            </Button>
          </Space>
        </div>
      </div>
    </header>
  );
};

export default Header;
