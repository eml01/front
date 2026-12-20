/**
 * Single source of truth for displaying features on the frontend.
 * Response from GET v3/accounting/features (when activeDepartment changes).
 * Use hasFeature(features, FeatureSlug.DAY_VIEW).
 */

import { IFeature } from './features.model';

export interface Feature {
  featureName: string;
  slug: string;
  quantity: number;
  group: string;
  used?: number;
  scope?: 'sections' | 'departments' | null;
}

/**
 * Merged features object used by hasFeature().
 * - old: populated when newPricing === false (from GET v3/get-features)
 * - new: populated when newPricing === true (from GET v3/accounting/features)
 */
export interface Features {
  old: IFeature[];
  new: Feature[];
}

export interface Pack {
  id: number;
  packId: number;
  packName: string;
  slug: string;
}

export interface FeaturesContext {
  newPricing: boolean;
  packs: Pack[];
  features: Feature[];
  salesManagerEmail?: string | null;
}
