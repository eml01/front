import Icon from '@/components/icon/Icon';
import {
  ApplicationProfile,
  RecommendationType,
  ScorecardAggregation,
  ScorecardCriterion,
} from '@/pages/app/team/recruitment/types';
import colors from '@/styles/colors';
import { Alert, Button, Space, Tag } from 'antd';
import moment from 'moment';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { RECOMMENDATION_COLOR, TabPaneStyled } from './drawerTabShared';

export const ScorecardsTab: React.FC<{
  app: ApplicationProfile;
  readOnly?: boolean;
  aggregation?: ScorecardAggregation;
  aggError: boolean;
  criteria?: ScorecardCriterion[];
  onAdd: () => void;
}> = ({ app, readOnly, aggregation, aggError, criteria, onAdd }) => {
  const { t } = useTranslation('recruitment');
  const criterionNames = useMemo(() => {
    const names = new Map<string, string>();
    app.scorecards.forEach((s) => s.ratings.forEach((r) => names.set(r.criterionId, r.criterionName)));
    (criteria ?? []).forEach((cr) => names.set(cr.id, cr.name));
    return names;
  }, [app.scorecards, criteria]);

  return (
    <ScorecardsTabStyled>
      {!readOnly && (
        <Button
          className="add-button"
          size="small"
          type="primary"
          icon={<Icon icon={['fas', 'plus']} />}
          onClick={onAdd}
        >
          {t('SCORECARD.NEW')}
        </Button>
      )}
      {aggError && <Alert className="info-alert" type="warning" showIcon message={t('COMMON.LOAD_ERROR')} />}
      {aggregation && aggregation.totalScorecards > 0 && (
        <div className="agg-box">
          <div className="agg-head">
            <span className="agg-score">
              {aggregation.averageRating != null ? aggregation.averageRating.toFixed(1) : '—'}
            </span>
            <span className="slash-muted">/5</span>
            <span className="agg-count">{t('SCORECARD.SUBMISSIONS', { n: aggregation.totalScorecards })}</span>
          </div>
          <Space wrap size={6}>
            {(Object.keys(aggregation.recommendationBreakdown) as RecommendationType[]).map((r) => (
              <Tag className="status-tag" key={r} color={RECOMMENDATION_COLOR[r]}>
                {t(`RECOMMENDATION.${r.toUpperCase()}`)}: {aggregation.recommendationBreakdown[r]}
              </Tag>
            ))}
          </Space>
          {aggregation.criteriaAverages.length > 0 && (
            <div className="criteria-block">
              {aggregation.criteriaAverages.map((ca) => (
                <div className="sub-meta" key={ca.criterionId}>
                  {criterionNames.get(ca.criterionId) ?? '—'}: <b className="blue-strong">{ca.average.toFixed(1)}</b>/5
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {app.scorecards.length === 0 && <div className="empty-hint">{t('DRAWER.EMPTY.SCORECARDS')}</div>}
      {app.scorecards.map((card) => (
        <div className="card-block" key={card.id}>
          <div className="row-head">
            <b>{card.userName}</b>
            {card.overallRecommendation && (
              <Tag className="status-tag" color={RECOMMENDATION_COLOR[card.overallRecommendation]}>
                {t(`RECOMMENDATION.${card.overallRecommendation.toUpperCase()}`)}
              </Tag>
            )}
            <span className="meta-right">{moment(card.createdAt).format('L')}</span>
          </div>
          {card.ratings.map((r) => (
            <div className="grey-line" key={r.criterionId}>
              {r.criterionName}: <b className="blue-strong">{r.rating ?? '—'}</b>
              {r.rating != null ? '/5' : ''}
              {r.comment ? ` — ${r.comment}` : ''}
            </div>
          ))}
          {card.comment && <div className="margin-top-4">{card.comment}</div>}
        </div>
      ))}
    </ScorecardsTabStyled>
  );
};

const ScorecardsTabStyled = styled(TabPaneStyled)`
  .blue-strong {
    color: ${colors.blue};
  }

  .agg-box {
    background: ${colors.greenExtraLight};
    border-radius: 6px;
    padding: 12px 14px;
    margin-bottom: 16px;
  }

  .agg-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 8px;
  }

  .agg-score {
    font-size: 22px;
    font-weight: 800;
    color: ${colors.green};
  }

  .slash-muted {
    color: ${colors.grey};
  }

  .agg-count {
    color: ${colors.grey};
    font-size: 12px;
    margin-left: auto;
  }

  .criteria-block {
    margin-top: 10px;
  }

  .info-alert {
    margin-bottom: 12px;
  }
`;
