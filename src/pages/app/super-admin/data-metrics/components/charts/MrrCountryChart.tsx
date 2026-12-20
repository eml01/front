import React, { FC } from 'react';
import moment from 'moment';
import { formatPrice } from '@/utils';
import { useMrrForCountries } from '../../hooks';
import BarChart from '../BarChart';
import Footer from '../Footer';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const countryNames: Record<string, string> = {
  BE: 'Belgium',
  FR: 'France',
  ES: 'Spain',
  NL: 'Netherlands',
  MA: 'Morocco',
};

type MrrCountryChartProps = ChartProps & {
  country: 'BE' | 'FR' | 'ES' | 'NL' | 'MA';
};

const MrrCountryChart: FC<MrrCountryChartProps> = ({ startDate, endDate, country }) => {
  const { mrrForCountries, loading } = useMrrForCountries(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => {
        const countryData = mrrForCountries.data.find((m) => m.country === country);
        const meta = mrrForCountries.meta[country];
        if (!countryData) return null;

        return (
          <>
            <div className="header-wrapper">
              <span className="title">MRR {countryNames[country]}</span>
              <span className="amount">{formatPrice(meta.mrr_current.amount / 100, undefined, 0)}</span>
            </div>
            <BarChart
              data={{
                labels: countryData.analytics.map((r) => moment(r.date).format('MMM YY')),
                datasets: [
                  {
                    label: '',
                    data: countryData.analytics.map((a) => Math.round(a.amount / 100)),
                    changeAmount: countryData.analytics.map((a) => a.changeAmount / 100),
                    changePercentage: countryData.analytics.map((a) => a.changePercentage),
                    changePercentageLastYear: countryData.analytics.map((a) => a.changePercentageLastYear),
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
              last_30_days={meta.mrr_30_days_ago}
              last_60_days={meta.mrr_60_days_ago}
              last_180_days={meta.mrr_180_days_ago}
              last_365_days={meta.mrr_365_days_ago}
            />
          </>
        );
      }}</ChartCard>
  );
};

export default MrrCountryChart;
