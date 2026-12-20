import React, { FC } from 'react';
import moment from 'moment';
import { useNetMrrChurnRate } from '../../hooks';
import BarChart from '../BarChart';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const NetMrrChurnRateChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { netMrrChurnRate, loading } = useNetMrrChurnRate(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">Net MRR Churn Rate</span>
        <span className="amount">{netMrrChurnRate[netMrrChurnRate.length - 1].percentage}%</span>
      </div>
      <BarChart
        data={{
          labels: netMrrChurnRate.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: netMrrChurnRate.map((r) => r.percentage),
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

export default NetMrrChurnRateChart;
