import recruitmentApi from '@/api/recruitment';
import {
  RECOMMENDATION_TYPES,
  RecommendationType,
  Scorecard,
  ScorecardAggregation,
  toRecommendation,
  Wrapped,
} from '@/pages/app/team/recruitment/types';
import { AggregationResource, ScorecardResource, ScorecardWritePayload } from '../types/scorecards';

const mapScorecard = (r: ScorecardResource, applicationId: string): Scorecard => ({
  id: r.id,
  applicationId: r.applicationId ?? applicationId,
  userName: r.userName ?? '',
  ratings: (r.ratings ?? []).map((rt) => ({
    criterionId: rt.criterionId ?? '',
    criterionName: rt.criterionName ?? '',
    rating: rt.rating ?? null,
    comment: rt.comment ?? null,
  })),
  overallRecommendation: toRecommendation(r.overallRecommendation),
  comment: r.comment ?? null,
  createdAt: r.createdAt ?? '',
});

const mapAggregation = (r: AggregationResource): ScorecardAggregation => ({
  totalScorecards: r.totalScorecards ?? 0,
  averageRating: r.averageRating ?? null,
  recommendationBreakdown: Object.fromEntries(
    Object.entries(r.recommendationBreakdown ?? {}).filter(([k]) =>
      RECOMMENDATION_TYPES.includes(k as RecommendationType),
    ),
  ) as Partial<Record<RecommendationType, number>>,
  criteriaAverages: Object.entries(r.criteriaAverages ?? {}).map(([criterionId, average]) => ({
    criterionId,
    average,
  })),
});

export const getScorecardAggregation = async (
  departmentId: string,
  applicationId: string,
): Promise<ScorecardAggregation> => {
  const { response } = await recruitmentApi<Wrapped<AggregationResource>>(
    `${departmentId}/applications/${applicationId}/scorecards/aggregation`,
  );
  return mapAggregation(response.data);
};

export const submitScorecard = async (
  departmentId: string,
  applicationId: string,
  payload: ScorecardWritePayload,
): Promise<Scorecard> => {
  const { response } = await recruitmentApi<Wrapped<ScorecardResource>>(
    `${departmentId}/applications/${applicationId}/scorecards`,
    { method: 'POST', body: JSON.stringify(payload) },
  );
  return mapScorecard(response.data, applicationId);
};
