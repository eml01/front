import { RecommendationType } from '@/pages/app/team/recruitment/types';

export type RatingResource = {
  id?: string | null;
  criterionId?: string | null;
  criterionName?: string | null;
  criterionDescription?: string | null;
  rating?: number | null;
  comment?: string | null;
  createdAt?: string | null;
};

export type ScorecardResource = {
  id: string;
  applicationId?: string | null;
  userName?: string | null;
  overallRecommendation?: string | null;
  overallRecommendationLabel?: string | null;
  comment?: string | null;
  ratings?: RatingResource[] | null;
  createdAt?: string | null;
};

export type AggregationResource = {
  totalScorecards?: number | null;
  averageRating?: number | null;
  recommendationBreakdown?: Record<string, number> | null;
  criteriaAverages?: Record<string, number> | null;
};

export type ScorecardWritePayload = {
  overallRecommendation: RecommendationType;
  comment?: string | null;
  ratings: { criterionId: string; rating: number; comment?: string | null }[];
};
