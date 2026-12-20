import { PayslipStatus } from '@/pages/app/payslips/api';
import { UploadOutlined } from '@ant-design/icons';
import { Button, Select } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Option } = Select;

interface Props {
  className?: string;
  onUploadClick: () => void;
  selectedStatus: PayslipStatus[];
  onStatusChange: (status: PayslipStatus[]) => void;
  selectedRecordId?: number;
  onRecordIdChange: (recordId: number | undefined) => void;
  users: Array<{ recordId?: string; displayName?: string }>;
}

const Header: React.FC<Props> = ({
  className,
  onUploadClick,
  selectedStatus,
  onStatusChange,
  selectedRecordId,
  onRecordIdChange,
  users,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: false });

  return (
    <header className={className}>
      <div className="left">
        <h2>{t('PAYSLIPS.TITLE')}</h2>
      </div>
      <div className="right">
        <Select
          mode="multiple"
          placeholder={t('PAYSLIPS.FILTERS.STATUS')}
          style={{ minWidth: 200 }}
          value={selectedStatus}
          onChange={onStatusChange}
          allowClear
        >
          <Option value="pending_extraction">{t('PAYSLIPS.STATUS.PENDING_EXTRACTION')}</Option>
          <Option value="pending">{t('PAYSLIPS.STATUS.PENDING')}</Option>
          <Option value="auto_assigned">{t('PAYSLIPS.STATUS.AUTO_ASSIGNED')}</Option>
          <Option value="manually_assigned">{t('PAYSLIPS.STATUS.MANUALLY_ASSIGNED')}</Option>
          <Option value="rejected">{t('PAYSLIPS.STATUS.REJECTED')}</Option>
          <Option value="approved">{t('PAYSLIPS.STATUS.APPROVED')}</Option>
        </Select>

        <Select
          placeholder={t('PAYSLIPS.FILTERS.COLLABORATOR')}
          style={{ minWidth: 200 }}
          value={selectedRecordId}
          onChange={onRecordIdChange}
          allowClear
        >
          {users.map((user) => (
            <Option key={user.recordId} value={user.recordId ? parseInt(user.recordId) : undefined}>
              {user.displayName}
            </Option>
          ))}
        </Select>

        <Button type="primary" icon={<UploadOutlined />} onClick={onUploadClick}>
          {t('PAYSLIPS.UPLOAD.TITLE')}
        </Button>
      </div>
    </header>
  );
};

export default styled(Header)`
  display: flex;
  align-items: center;
  justify-content: space-between;

  .right {
    display: flex;
    align-items: center;
    gap: 10px;
  }
`;
