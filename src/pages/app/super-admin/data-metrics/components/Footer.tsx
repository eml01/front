import React, { FC } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import { formatPrice } from '@/utils';

type FooterProps = {
  last_30_days: {
    amount: number;
    changePercentage: number;
  };
  last_60_days: {
    amount: number;
    changePercentage: number;
  };
  last_180_days: {
    amount: number;
    changePercentage: number;
  };
  last_365_days: {
    amount: number;
    changePercentage: number;
  };
  className?: string;
};

const Footer: FC<FooterProps> = ({ last_30_days, last_60_days, last_180_days, last_365_days, className }) => {
  return (
    <div className={className}>
      <span className={'item-wrapper'}>
        <span className={'value'}>
          {formatPrice(last_30_days.amount / 100, undefined, 0)}
          <span className={'percentage'}>{last_30_days.changePercentage}%</span>
        </span>
        <span className={'title'}>Last 30 days</span>
      </span>
      <span className={'item-wrapper'}>
        <span className={'value'}>
          {formatPrice(last_60_days.amount / 100, undefined, 0)}
          <span className={'percentage'}>{last_60_days.changePercentage}%</span>
        </span>
        <span className={'title'}>Last 60 days</span>
      </span>
      <span className={'item-wrapper'}>
        <span className={'value'}>
          {formatPrice(last_180_days.amount / 100, undefined, 0)}
          <span className={'percentage'}>{last_180_days.changePercentage}%</span>
        </span>
        <span className={'title'}>Last 180 days</span>
      </span>
      <span className={'item-wrapper'}>
        <span className={'value'}>
          {formatPrice(last_365_days.amount / 100, undefined, 0)}
          <span className={'percentage'}>{last_365_days.changePercentage}%</span>
        </span>
        <span className={'title'}>Last 365 days</span>
      </span>
    </div>
  );
};

const FooterStyled = styled(Footer)`
  border-top: 1px solid ${colors.greyLight};
  margin-top: 20px;
  padding-top: 20px;
  display: flex;
  justify-content: space-between;

  .item-wrapper {
    display: flex;
    flex-direction: column;

    .title {
      color: ${colors.grey};
    }

    .value {
      font-size: 14px;
      font-weight: 600;

      .percentage {
        margin-left: 10px;
        color: ${colors.green};
      }
    }
  }
`;

export default FooterStyled;
