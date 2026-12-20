import React, { FC } from 'react';
import moment from 'moment';
import { formatPrice } from '@/utils';
import { useMrrWithExcludedCountries } from '../../hooks';
import BarChart from '../BarChart';
import Footer from '../Footer';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const MrrOtherCountriesChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { mrrWithExcludedCountries, loading } = useMrrWithExcludedCountries(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">MRR Other Countries</span>
        <span className="amount">{formatPrice(mrrWithExcludedCountries.meta.mrr_current.amount / 100, undefined, 0)}</span>
        {!!mrrWithExcludedCountries.meta.mrr_current.changePercentage && (
          <span className="percentage">{mrrWithExcludedCountries.meta.mrr_current.changePercentage}%</span>
        )}
      </div>
      <BarChart
        data={{
          labels: mrrWithExcludedCountries.data.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: mrrWithExcludedCountries.data.map((r) => Math.round(r.amount / 100)),
              changeAmount: mrrWithExcludedCountries.data.map((r) => r.changeAmount / 100),
              changePercentage: mrrWithExcludedCountries.data.map((r) => r.changePercentage),
              changePercentageLastYear: mrrWithExcludedCountries.data.map((r) => r.changePercentageLastYear),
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
        last_30_days={mrrWithExcludedCountries.meta.mrr_30_days_ago}
        last_60_days={mrrWithExcludedCountries.meta.mrr_60_days_ago}
        last_180_days={mrrWithExcludedCountries.meta.mrr_180_days_ago}
        last_365_days={mrrWithExcludedCountries.meta.mrr_365_days_ago}
      />
      </>
    )}</ChartCard>
  );
};

export default MrrOtherCountriesChart;
