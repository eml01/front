import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingCustomerDetails } from '@/types/super-admin/accounting/index.model';
import { Button } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  customerDetails: IAccountingCustomerDetails | null;
}

const Header: React.FC<Props> = ({ className, customerDetails }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const history = useHistory();

  return (
    <div className={className}>
      <h2>
        <Button type="link" onClick={() => history.goBack()}>
          <div className="left-arrow">
            <i className="icon-up-big" />
          </div>
        </Button>
        Customers -{' '}
        <span>
          {customerDetails?.account.company} (ID: {customerDetails?.customer.id})
        </span>
      </h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Button
          type="primary"
          onClick={() =>
            history.push(`/app/super-admin/accounting/invoices/new?accountId=${customerDetails?.account.id}`)
          }
        >
          Create invoice
        </Button>
        {customerDetails?.subscription && (
          <Button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              history.push(`/app/super-admin/accounting/subscriptions/${customerDetails?.subscription?.id}`);
            }}
            type="ghost"
            style={{
              textTransform: 'uppercase',
              backgroundColor: customerDetails.subscription.billing_period_unit == 'month' ? 'beige' : 'lightblue',
            }}
          >
            {customerDetails.subscription.billing_period_unit}
          </Button>
        )}
        {customerDetails?.account.id && customerDetails.account.department_id && (
          <Button
            href={`${process.env.REACT_APP_APP_URL}/app/super-admin/accounts/${customerDetails.account.id}/${customerDetails.account.department_id}`}
            target="_blank"
            onClick={(e) => {
              e.stopPropagation();
            }}
            style={{ paddingBottom: 0 }}
            type="ghost"
          >
            <i className="icon-shyfter" style={{ color: colors.green }} />
          </Button>
        )}
        {customerDetails?.customer.stripe_customer_id && (
          <Button
            href={`https://dashboard.stripe.com/customers/${customerDetails?.customer.stripe_customer_id}`}
            target="_blank"
            onClick={(e) => {
              e.stopPropagation();
            }}
            style={{ paddingBottom: 0 }}
            type="ghost"
          >
            <i className="icon-stripe" style={{ color: colors.purple }} />
          </Button>
        )}
        {customerDetails?.customer.chartmogul_id && (
          <Button
            href={`https://chartmogul.com/customers/${customerDetails?.customer.chartmogul_id}`}
            target="_blank"
            onClick={(e) => {
              e.stopPropagation();
            }}
            type="ghost"
            style={{ paddingBottom: 0 }}
          >
            <i className="icon-chartmogul" style={{ color: colors.blue }} />
          </Button>
        )}
        {customerDetails?.customer.hubspot_customer_id && (
          <Button
            href={`https://app.hubspot.com/contacts/7504535/record/0-2/${customerDetails?.customer.hubspot_customer_id}`}
            target="_blank"
            onClick={(e) => {
              e.stopPropagation();
            }}
            type="ghost"
            style={{ paddingBottom: 0 }}
          >
            <i className="icon-hubspot" style={{ color: colors.red }} />
          </Button>
        )}
      </div>
    </div>
  );
};

export default styled(Header)`
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;

  h2 {
    font-weight: bold;
    display: flex;
    align-items: center;
    gap: 5px;

    span {
      color: ${colors.green};
    }
  }

  .left-arrow {
    transform: rotate(-90deg) !important;
  }
`;
