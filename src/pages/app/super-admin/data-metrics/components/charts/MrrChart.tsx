import React, { FC } from 'react';
import moment from 'moment';
import { formatPrice } from '@/utils';
import { useMrr } from '../../hooks';
import BarChart from '../BarChart';
import Footer from '../Footer';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const MrrChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { mrr, loading } = useMrr(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">MRR</span>
        <span className="amount">{formatPrice(mrr.data[mrr.data.length - 1].amount / 100, undefined, 0)}</span>
        {!!mrr.data[mrr.data.length - 1].changePercentage && (
          <span className="percentage">{mrr.data[mrr.data.length - 1].changePercentage}%</span>
        )}
      </div>
      <BarChart
        data={{
          labels: mrr.data.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: mrr.data.map((r) => Math.round(r.amount / 100)),
              changeAmount: mrr.data.map((r) => r.changeAmount / 100),
              changePercentage: mrr.data.map((r) => r.changePercentage),
              changePercentageLastYear: mrr.data.map((r) => r.changePercentageLastYear),
              ...barStyle,
            },
          ],
        }}
        labelRender={(item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        )}
        showDataLabels
      />
      <Footer
        last_30_days={mrr.meta.mrr_30_days_ago}
        last_60_days={mrr.meta.mrr_60_days_ago}
        last_180_days={mrr.meta.mrr_180_days_ago}
        last_365_days={mrr.meta.mrr_365_days_ago}
      />
      </>
    )}</ChartCard>
  );
};

export default MrrChart;
