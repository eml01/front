import React, { FC } from 'react';
import moment from 'moment';
import { formatPrice } from '@/utils';
import { useArpa } from '../../hooks';
import BarChart from '../BarChart';
import Footer from '../Footer';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const ArpaChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { arpa, loading } = useArpa(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">Arpa</span>
        <span className="amount">{formatPrice(arpa.meta.arpa_current.amount / 100, undefined, 0)}</span>
        {!!arpa.meta.arpa_current.changePercentage && (
          <span className="percentage">{arpa.meta.arpa_current.changePercentage}%</span>
        )}
      </div>
      <BarChart
        data={{
          labels: arpa.data.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: arpa.data.map((r) => Math.round(r.amount / 100)),
              changeAmount: arpa.data.map((r) => r.changeAmount / 100),
              changePercentage: arpa.data.map((r) => r.changePercentage),
              changePercentageLastYear: arpa.data.map((r) => r.changePercentageLastYear),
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
        last_30_days={arpa.meta.arpa_30_days_ago}
        last_60_days={arpa.meta.arpa_60_days_ago}
        last_180_days={arpa.meta.arpa_180_days_ago}
        last_365_days={arpa.meta.arpa_365_days_ago}
      />
      </>
    )}</ChartCard>
  );
};

export default ArpaChart;
