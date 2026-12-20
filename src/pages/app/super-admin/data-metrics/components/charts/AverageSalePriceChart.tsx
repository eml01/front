import React, { FC } from 'react';
import moment from 'moment';
import { formatPrice } from '@/utils';
import { useAverageSalesPrice } from '../../hooks';
import BarChart from '../BarChart';
import Footer from '../Footer';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const AverageSalePriceChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { averageSalePrice, loading } = useAverageSalesPrice(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">Average Sale Price</span>
        <span className="amount">{formatPrice(averageSalePrice.meta.asp_current.amount / 100, undefined, 0)}</span>
        {!!averageSalePrice.meta.asp_current.changePercentage && (
          <span className="percentage">{averageSalePrice.meta.asp_current.changePercentage}%</span>
        )}
      </div>
      <BarChart
        data={{
          labels: averageSalePrice.data.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: averageSalePrice.data.map((r) => Math.round(r.amount / 100)),
              changeAmount: averageSalePrice.data.map((r) => r.changeAmount / 100),
              changePercentage: averageSalePrice.data.map((r) => r.changePercentage),
              changePercentageLastYear: averageSalePrice.data.map((r) => r.changePercentageLastYear),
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
        last_30_days={averageSalePrice.meta.asp_30_days_ago}
        last_60_days={averageSalePrice.meta.asp_60_days_ago}
        last_180_days={averageSalePrice.meta.asp_180_days_ago}
        last_365_days={averageSalePrice.meta.asp_365_days_ago}
      />
      </>
    )}</ChartCard>
  );
};

export default AverageSalePriceChart;
