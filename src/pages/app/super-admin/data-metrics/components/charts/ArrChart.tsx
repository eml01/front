import React, { FC } from 'react';
import moment from 'moment';
import { formatPrice } from '@/utils';
import { useArr } from '../../hooks';
import BarChart from '../BarChart';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const ArrChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { arr, loading } = useArr(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">ARR</span>
        <span className="amount">{formatPrice(arr[arr.length - 1].amount / 100, undefined, 0)}</span>
        {!!arr[arr.length - 1].changePercentage && (
          <span className="percentage">{arr[arr.length - 1].changePercentage}%</span>
        )}
      </div>
      <BarChart
        data={{
          labels: arr.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: arr.map((r) => Math.round(r.amount / 100)),
              changeAmount: arr.map((r) => r.changeAmount / 100),
              changePercentage: arr.map((r) => r.changePercentage),
              changePercentageLastYear: arr.map((r) => r.changePercentageLastYear),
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

export default ArrChart;
