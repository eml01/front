import React, { FC } from 'react';
import moment from 'moment';
import { useCustomers } from '../../hooks';
import BarChart from '../BarChart';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const CustomersChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { customers, loading } = useCustomers(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">Customers</span>
        <span className="amount">{customers[customers.length - 1].count}</span>
      </div>
      <BarChart
        data={{
          labels: customers.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: customers.map((r) => r.count),
              ...barStyle,
            },
          ],
        }}
        labelRender={(item: any) => <GraphTooltip item={item} value={item.formattedValue} />}
        showDataLabels
      />
      </>
    )}</ChartCard>
  );
};

export default CustomersChart;
