import React, { FC } from 'react';
import moment from 'moment';
import { useChurn } from '../../hooks';
import BarChart from '../BarChart';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const CustomersChurnRateChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { churn, loading } = useChurn(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">Customers Churn Rate</span>
        <span className="amount">{churn?.[churn?.length - 1]?.revenueChurnAmount}%</span>
      </div>
      <BarChart
        data={{
          labels: churn.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: churn.map((r) => r.revenueChurnAmount),
              ...barStyle,
            },
          ],
        }}
        labelRender={(item: any) => <GraphTooltip item={item} value={`${item.formattedValue}%`} />}
        showDataLabels
      />
      </>
    )}</ChartCard>
  );
};

export default CustomersChurnRateChart;
