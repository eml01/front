import React, { FC } from 'react';
import moment from 'moment';
import { formatPrice } from '@/utils';
import { useClv } from '../../hooks';
import BarChart from '../BarChart';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const ClvChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { clv, loading } = useClv(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">Customer Life Time Value</span>
        <span className="amount">{formatPrice(clv[clv.length - 1].customersLifetimeValue / 100, undefined, 0)}</span>
      </div>
      <BarChart
        data={{
          labels: clv.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: clv.map((r) => Math.round(r.customersLifetimeValue / 100)),
              ...barStyle,
            },
          ],
        }}
        labelRender={(item: any) => <GraphTooltip item={item} value={`${item.formattedValue}€`} />}
        showDataLabels
      />
      </>
    )}</ChartCard>
  );
};

export default ClvChart;
