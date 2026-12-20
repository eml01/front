import React, { FC } from 'react';
import styled from 'styled-components';
import { Button, message } from 'antd';
import { useEnableSmartAnalytics } from '../hooks';
import { useGetSmartAnalyticsStatus } from '@/pages/app/components/hooks';
import { IAdminAccountSettings } from '@/pages/app/super-admin/accounts/account';

type SmartAnalyticsProps = {
  currentSettings: Partial<IAdminAccountSettings>;
  className?: string;
};

const SmartAnalytics: FC<SmartAnalyticsProps> = ({ currentSettings, className }) => {
  const { smartAnalyticsStatus, isLoading: statusLoading } = useGetSmartAnalyticsStatus(currentSettings.accountId!);
  const { enableSmartAnalytics, isLoading: updateLoading } = useEnableSmartAnalytics(currentSettings.accountId!, () => {
    message.success('Smart analytics enabled. Wait a few minutes for the data to process.', 5);
  });

  return (
    <div className={`${className} card-shadow`}>
      <h3>Smart Analytics</h3>
      <Button
        size={'small'}
        type={'primary'}
        disabled={statusLoading || !!smartAnalyticsStatus}
        loading={updateLoading}
        onClick={() => enableSmartAnalytics()}
      >
        Enable
      </Button>
    </div>
  );
};

const SmartAnalyticsStyled = styled(SmartAnalytics)`
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;

  h3 {
    margin: 0;
  }
`;

export default SmartAnalyticsStyled;
