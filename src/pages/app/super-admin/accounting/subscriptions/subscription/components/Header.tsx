import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingSubscription } from '@/types/super-admin/accounting/index.model';
import { getContrast, handleError } from '@/utils';
import { Button, message, Select } from 'antd';
import { SelectValue } from 'antd/es/select';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  subscriptionDetails?: IAccountingSubscription;
  getSubscriptionDetails: () => void
}

const Header: React.FC<Props> = ({ className, subscriptionDetails, getSubscriptionDetails }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const history = useHistory();

  const [status, setStatus] = useState<string>('');

  useEffect(() => {
    if (!subscriptionDetails) return;
    setStatus(subscriptionDetails.status)
  }, [subscriptionDetails])

  const onChangeStatus = (e: SelectValue) => {
    if (!subscriptionDetails) return;
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/subscriptions/${subscriptionDetails.id}`,
        {
          status: e
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        getSubscriptionDetails();
        message.success(`Invoice ${subscriptionDetails.company} switched to ${e}`)
      })
      .catch((err) => {
        handleError(err);
      });
  }

  const color = subscriptionDetails
    ? subscriptionDetails.status == 'active'
    ? colors.green
    : subscriptionDetails.status == 'cancelled'
    ? colors.red
    : subscriptionDetails.status == 'paused'
    ? colors.blueLightPastel
    : colors.orange
    : colors.green

  return (
    <div className={className}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 25, marginBottom: 9 }}>
          <h2>
            <Button type="link" onClick={() => history.goBack()}>
              <div className="left-arrow">
                <i className="icon-up-big" />
              </div>
            </Button>
            Subscription #{subscriptionDetails?.id}
          </h2>
          <Button
            type="primary"
            style={{
              backgroundColor: color,
              color: getContrast(color),
              borderColor: color
            }}
          >
            {subscriptionDetails?.status}
          </Button>
        </div>
      </div>
      <div className="actions">
        <Select
          allowClear={true}
          showSearch
          optionFilterProp="children"
          placeholder="Status"
          filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
          dropdownMatchSelectWidth={false}
          onChange={onChangeStatus}
          value={status}
        >
          <Select.Option key="active" value="active">ACTIVE</Select.Option>
          <Select.Option key="cancelled" value="cancelled">CANCELLED</Select.Option>
          <Select.Option key="paused" value="paused">PAUSED</Select.Option>
          <Select.Option key="pending" value="pending">PENDING</Select.Option>
        </Select>
      </div>
    </div>
  );
};

export default styled(Header)`
  padding: 20px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;

  h2 {
    font-weight: bold;
    display: flex;
    align-items: center;
    gap: 5px;
    margin-bottom: 0;

    span {
      color: ${colors.green};
    }
  }

  .left-arrow {
    transform: rotate(-90deg) !important;
  }

  .bottom {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }

  .info {
    display: flex;
    flex-direction: column;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }
`;
