import React, { FC } from 'react';
import moment from 'moment';
import { formatPrice } from '@/utils';
import { useNewBusinessMrr } from '../../hooks';
import BarChart from '../BarChart';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const NewBusinessMrrChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { newBusinessMrr, loading } = useNewBusinessMrr(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">New Business MRR</span>
        <span className="amount">{formatPrice(newBusinessMrr[newBusinessMrr.length - 1].amount / 100, undefined, 0)}</span>
      </div>
      <BarChart
        data={{
          labels: newBusinessMrr.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: newBusinessMrr.map((r) => Math.round(r.amount / 100)),
              changeAmount: newBusinessMrr.map((r) => r.changeAmount / 100),
              changePercentage: newBusinessMrr.map((r) => r.changePercentage),
              changePercentageLastYear: newBusinessMrr.map((r) => r.changePercentageLastYear),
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
      </>
    )}</ChartCard>
  );
};

export default NewBusinessMrrChart;
