import rc from '@/pages/app/team/recruitment/styles/tokens';
import React from 'react';
import styled from 'styled-components';

export type FunnelStep = {
  id: string;
  name: string;
  count: number;
};

type Props = {
  steps: FunnelStep[];
  className?: string;
};

// The fill darkens toward the top of the funnel, so depth is legible at a glance
// even before reading the numbers.
const FILLS = [rc.teal, '#0E7A6B', '#1AAE72', '#1FD07A', rc.green];

/**
 * The design's recruitment funnel: one row per stage, each showing its count and
 * its share of the widest stage, over a track that shrinks as candidates drop
 * out. Shares are taken against the first stage, which is what "42 %" means on
 * the design's second row.
 */
const StageFunnel: React.FC<Props> = ({ steps, className }) => {
  const top = steps[0]?.count ?? 0;

  return (
    <div className={className}>
      {steps.map((step, i) => {
        const share = top > 0 ? Math.round((step.count / top) * 100) : 0;
        return (
          <div className="funnel-step" key={step.id}>
            <div className="funnel-head">
              <span className="funnel-name">{step.name}</span>
              <span className="funnel-figures">
                {i === 0 ? step.count : `${step.count} · ${share} %`}
              </span>
            </div>
            <div className="funnel-track">
              <div
                className="funnel-fill"
                style={{ width: `${share}%`, background: FILLS[Math.min(i, FILLS.length - 1)] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const StageFunnelStyled = styled(StageFunnel)`
  .funnel-step {
    margin-bottom: 14px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .funnel-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 7px;
  }

  .funnel-name {
    font-size: 13px;
    font-weight: 600;
    color: ${rc.text};
  }

  .funnel-figures {
    font-size: 13px;
    color: ${rc.textMuted};
  }

  .funnel-track {
    height: 10px;
    border-radius: ${rc.radiusPill}px;
    background: ${rc.canvas};
    overflow: hidden;
  }

  .funnel-fill {
    height: 100%;
    border-radius: ${rc.radiusPill}px;
    transition: width 0.3s ease;
  }
`;

export default StageFunnelStyled;
