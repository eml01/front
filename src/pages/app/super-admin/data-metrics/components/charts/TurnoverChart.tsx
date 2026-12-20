import React, { FC } from 'react';
import moment from 'moment';
import { formatPrice } from '@/utils';
import { useTurnover } from '../../hooks';
import BarChart from '../BarChart';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const TurnoverChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { turnover, loading } = useTurnover(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">Turnover</span>
        <span className="amount">
          {formatPrice(turnover.data[turnover.data.length - 1].amount / 100, undefined, 0)}
        </span>
      </div>
      <BarChart
        data={{
          labels: turnover.data.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: turnover.data.map((r) => Math.round(r.amount / 100)),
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

export default TurnoverChart;
