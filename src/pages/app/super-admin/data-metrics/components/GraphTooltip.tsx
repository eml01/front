import React, { FC } from 'react';
import colors from '@/styles/colors';
import { TooltipItem } from 'chart.js';

type GraphTooltipProps = {
  item: TooltipItem<'bar'>;
  value: string;
  comparedAmount?: string;
  comparedPercentage?: string;
  comparedPercentageYoY?: string;
};

const GraphTooltip: FC<GraphTooltipProps> = ({
  item,
  value,
  comparedAmount,
  comparedPercentage,
  comparedPercentageYoY,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <span
        style={{
          fontWeight: 600,
          fontSize: '15px',
        }}
      >
        {value}
      </span>
      <span>
        {comparedPercentage} {comparedAmount && `(${comparedAmount})`}
      </span>
      <span>{comparedPercentageYoY}</span>
      <span style={{ color: colors.green, marginTop: '5px' }}>{item.label}</span>
    </div>
  );
};

export default GraphTooltip;
