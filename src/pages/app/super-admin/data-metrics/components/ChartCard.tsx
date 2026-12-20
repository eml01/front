import React, { FC, ReactNode } from 'react';
import { Spin } from 'antd';

type ChartCardProps = {
  loading: boolean;
  children: () => ReactNode;
};

const ChartCard: FC<ChartCardProps> = ({ loading, children }) => {
  if (loading) {
    return (
      <div className="chart-wrapper" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
        <Spin spinning />
      </div>
    );
  }
  return <div className="chart-wrapper">{children()}</div>;
};

export default ChartCard;
