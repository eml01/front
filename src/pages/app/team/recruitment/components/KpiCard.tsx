import rc from '@/pages/app/team/recruitment/styles/tokens';
import React from 'react';
import styled from 'styled-components';
import Panel from './Panel';

type Props = {
  label: string;
  value: React.ReactNode;
  /** Short movement note shown next to the value, e.g. "+23" or "-3 j". */
  delta?: React.ReactNode;
  /** One-line context under the value, e.g. "30 derniers jours". */
  caption?: React.ReactNode;
  className?: string;
};

// Label first, then a large figure with its movement beside it, then context:
// the reading order of the Recrutement design's KPI row.
const KpiCard: React.FC<Props> = ({ label, value, delta, caption, className }) => (
  <Panel padding={18} className={className}>
    <div className="kpi-label">{label}</div>
    <div className="kpi-figure">
      <span className="kpi-value">{value}</span>
      {delta ? <span className="kpi-delta">{delta}</span> : null}
    </div>
    {caption ? <div className="kpi-caption">{caption}</div> : null}
  </Panel>
);

const KpiCardStyled = styled(KpiCard)`
  flex: 1 1 200px;
  min-width: 180px;

  .kpi-label {
    font-size: 12px;
    font-weight: 600;
    color: ${rc.textMuted};
  }

  .kpi-figure {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-top: 10px;
  }

  .kpi-value {
    font-size: 30px;
    font-weight: 600;
    line-height: 1.2;
    color: ${rc.text};
  }

  .kpi-delta {
    font-size: 12px;
    font-weight: 600;
    color: ${rc.teal};
  }

  .kpi-caption {
    margin-top: 6px;
    font-size: 11px;
    color: ${rc.textFaint};
  }
`;

export default KpiCardStyled;
