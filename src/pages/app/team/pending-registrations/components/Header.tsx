import React from 'react';
import { Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';

type Props = {
  className?: string;
  disabled: boolean;
  filter: string;
  onChange: (value: string) => void;
  userRecordId?: string;
  onUserChange: (recordId?: string) => void;
};

const Header: React.FC<Props> = ({ className, onChange, disabled, filter, userRecordId, onUserChange }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { users, loadingUsers } = useAppState();

  return (
    <header className={className}>
      <div className="left">
        <h2 style={{ marginLeft: 0 }}>{t('USERS.PENDING_REGISTRATIONS.TITLE')}</h2>
      </div>
      <div className="right" style={{ display: 'flex', gap: 10 }}>
        <Select
          value={userRecordId}
          onChange={onUserChange}
          placeholder={t('GLOBAL.USER')}
          optionFilterProp="label"
          loading={loadingUsers}
          disabled={disabled || loadingUsers}
          showSearch
          allowClear
          style={{ width: 220 }}
          options={users.map((user) => ({ value: user.recordId!, label: user.displayName }))}
        />
        <Select
          onChange={onChange}
          disabled={disabled}
          value={filter}
          style={{ width: 150 }}
          options={[
            { value: 'PENDING', label: t('GLOBAL.PENDING') },
            { value: 'COMPLETED', label: t('GLOBAL.COMPLETED') },
            { value: 'DELETED', label: t('pending-registrations.filters.deleted') },
          ]}
        />
      </div>
    </header>
  );
};

export default Header;
