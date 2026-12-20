import React, { FC } from 'react';
import moment from 'moment';
import { formatPrice } from '@/utils';
import { useNonRecurring } from '../../hooks';
import BarChart from '../BarChart';
import GraphTooltip from '../GraphTooltip';
import ChartCard from '../ChartCard';
import { barStyle, ChartProps } from './shared';

const ServiceInvoicesChart: FC<ChartProps> = ({ startDate, endDate }) => {
  const { nonRecurring, loading } = useNonRecurring(startDate, endDate);

  return (
    <ChartCard loading={loading}>{() => (
      <>
      <div className="header-wrapper">
        <span className="title">Service Invoices</span>
        <span className="amount">{formatPrice(nonRecurring[nonRecurring.length - 1].amount / 100, undefined, 0)}</span>
        {!!nonRecurring[nonRecurring.length - 1].changePercentage && (
          <span className="percentage">{nonRecurring[nonRecurring.length - 1].changePercentage}%</span>
        )}
      </div>
      <BarChart
        data={{
          labels: nonRecurring.map((r) => moment(r.date).format('MMM YY')),
          datasets: [
            {
              label: '',
              data: nonRecurring.map((r) => Math.round(r.amount / 100)),
              changeAmount: nonRecurring.map((r) => r.changeAmount / 100),
              changePercentage: nonRecurring.map((r) => r.changePercentage),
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
          />
        )}
        showDataLabels
      />
      </>
    )}</ChartCard>
  );
};

export default ServiceInvoicesChart;
