/**
 * The help drawer's Assistant tab is shown with hasFeature(ai-shyftie): the customer's ai-shyftie
 * feature on the new pricing, the ai-coach app installed (marketplace_apps_account) on the old one.
 */

import { Features } from '@/types/features-context.model';
import { IFeature } from '@/types/features.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';

const newPricing = (slugs: string[]): Features => ({
  old: [],
  new: slugs.map((slug) => ({ featureName: slug, slug, quantity: 1, group: 'general' })),
});

const oldPricing = (codes: string[]): Features => ({
  old: codes.map((code) => ({ code, installed: true } as IFeature)),
  new: [],
});

describe('Shyftie assistant feature', () => {
  it('comes with ai-shyftie on the new pricing', () => {
    expect(hasFeature(newPricing(['schedule', 'ai-shyftie']), FeatureSlug.AI_SHYFTIE)).toBe(true);
    expect(hasFeature(newPricing(['schedule']), FeatureSlug.AI_SHYFTIE)).toBe(false);
  });

  it('comes with the ai-coach app on the old pricing', () => {
    expect(hasFeature(oldPricing(['schedule', 'ai-coach']), FeatureSlug.AI_SHYFTIE)).toBe(true);
    expect(hasFeature(oldPricing(['schedule']), FeatureSlug.AI_SHYFTIE)).toBe(false);
  });

  it('is not shown before the features are loaded', () => {
    expect(hasFeature({ old: [], new: [] }, FeatureSlug.AI_SHYFTIE)).toBe(false);
  });
});
