import colors from '@/styles/colors';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

export type TodayAction = {
  key: string;
  count: number;
  label: string;
  /** One line of context under the figure, omitted when there is nothing to say. */
  detail?: string | null;
  /** Omitted when the figure speaks for itself: the card stays clickable. */
  linkLabel?: string | null;
  onClick: () => void;
};

type Props = {
  actions: TodayAction[];
  className?: string;
};

/**
 * The design's "to handle today" band: the three piles of work a recruiter should
 * clear before anything else, on the deep teal so they read as the one thing
 * above the reporting below.
 */
const TodayBand: React.FC<Props> = ({ actions, className }) => {
  const { t } = useTranslation('recruitment');

  return (
    <div className={className}>
      <div className="band-head">
        <span className="band-overline">{t('DASHBOARD.TODAY_TITLE')}</span>
        <span className="band-rule" />
      </div>
      <div className="band-cards">
        {actions.map((action) => (
          <div className="band-card" key={action.key} onClick={action.onClick} role="button" tabIndex={0}>
            <div className="card-figure">
              <span className="card-count">{action.count}</span>
              <span className="card-label">{action.label}</span>
            </div>
            {action.detail && <div className="card-detail">{action.detail}</div>}
            {action.linkLabel && <span className="card-link">{action.linkLabel} →</span>}
          </div>
        ))}
      </div>
    </div>
  );
};

const TodayBandStyled = styled(TodayBand)`
  /* White band, grey cards: the reverse of the first draft, per Lionel. */
  background: #ffffff;
  border-radius: 20px;
  padding: 22px 24px;
  margin-bottom: 16px;

  .band-head {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 18px;
  }

  .band-overline {
    flex: 0 0 auto;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #667085;
  }

  .band-rule {
    flex: 1;
    height: 1px;
    background: #dde3ea;
  }

  .band-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 20px;
  }

  .band-card {
    background: #efefef;
    border: 1px solid #e4e9ef;
    border-radius: 14px;
    padding: 18px;
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
      border-color: ${colors.green};
    }
  }

  .card-figure {
    display: flex;
    align-items: baseline;
    gap: 8px;
    flex-wrap: wrap;
  }

  .card-count {
    font-size: 32px;
    font-weight: 600;
    line-height: 1.1;
    color: #1f2c3d;
  }

  .card-label {
    font-size: 13px;
    color: #1f2c3d;
  }

  .card-detail {
    margin-top: 6px;
    font-size: 12px;
    color: #667085;
  }

  .card-link {
    display: inline-block;
    margin-top: 12px;
    font-size: 12px;
    font-weight: 600;
    color: ${colors.green};
  }
`;

export default TodayBandStyled;
