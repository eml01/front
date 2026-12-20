import React, { FC } from 'react';
import { Spin } from 'antd';

type StatisticCardProps = {
  label: string;
  loading: boolean;
  value?: number;
  unit: string;
  formatter: Intl.NumberFormat;
};

const StatisticCard: FC<StatisticCardProps> = ({ label, loading, value, unit, formatter }) => {
  return (
    <div className="statistic-wrapper">
      {loading ? (
        <Spin size="small" />
      ) : (
        <>
          <span className="title">{label}</span>
          <span className="amount">
            {formatter
              .format(value ?? 0)
              .replace(/(\.|,)00$/g, '')
              .replace(/,/g, '.')}
            {unit}
          </span>
        </>
      )}
    </div>
  );
};

export default StatisticCard;
