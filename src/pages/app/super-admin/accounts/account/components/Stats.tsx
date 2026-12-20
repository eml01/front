import { Button } from 'antd';
import moment from 'moment';
import React from 'react';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { IAdminAccountSettings } from '../index';
interface Props {
  className?: string;
  currentSettings: Partial<IAdminAccountSettings>;
}

const Stats: React.FC<Props> = ({ className, currentSettings }) => {
  const { accountId, departmentId, resourceId } = currentSettings || {};
  const stats = currentSettings?.department?.stats;
  const history = useHistory();

  const onViewMoreStats = () => {
    localStorage.setItem(
      'iac-filters',
      JSON.stringify([
        {
          id: `${moment().unix()}`,
          field: 'account_id',
          option: 'equals-to',
          value: accountId,
        },
      ]),
    );
    history.push('/app/super-admin/iac?autoApply=true');
  };

  return (
    <div className={`${className} card-shadow`}>
      <div>Account ID : {accountId}</div>
      <div>Department ID : {departmentId}</div>
      <div>
        Created at :{' '}
        {currentSettings.created_at ? moment.unix(currentSettings.created_at).format('YYYY-MM-DD HH:mm:ss') : ''}
      </div>
      <div>Total users : {stats?.total_users}</div>
      <div>Next active shifts : {stats?.next_approved_shifts}</div>
      <div>Next inactive shifts : {stats?.next_unapproved_shifts}</div>
      <div>M-1 Shift Activity : {stats?.previous_month_approved_shifts}</div>
      <div>-15 days Clocking activity : {stats?.previous_15days_clockings}</div>
      <Button onClick={onViewMoreStats} type="ghost" style={{ marginTop: 10 }}>
        More stats
      </Button>
    </div>
  );
};

export default styled(Stats)``;
