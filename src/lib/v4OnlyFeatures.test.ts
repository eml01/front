/**
 * The Shyfter API v4 is sold in the v4 app only: the pricing screens hide it, and the integrations
 * catalogue lists it, like the API it replaces, as moved to the v4.
 */

import { isMovedToV4Feature, isV4OnlyFeature, withoutV4OnlyFeatures } from '@/lib/v4OnlyFeatures';

describe('v4-only features', () => {
  it('names the Shyfter API v4 only', () => {
    expect(isV4OnlyFeature('shyfter-api')).toBe(true);
    expect(isV4OnlyFeature('shyfter-api-old')).toBe(false);
    expect(isV4OnlyFeature('schedule')).toBe(false);
    expect(isV4OnlyFeature(undefined)).toBe(false);
    expect(isV4OnlyFeature(null)).toBe(false);
  });

  it('keeps every other feature, in order', () => {
    const features = [
      { id: 1, slug: 'schedule' },
      { id: 2, slug: 'shyfter-api' },
      { id: 3, slug: 'shyfter-api-old' },
      { id: 4 },
    ];

    expect(withoutV4OnlyFeatures(features, (feature) => feature.slug).map((feature) => feature.id)).toEqual([1, 3, 4]);
  });

  it('names both Shyfter APIs as moved to the v4: listed, no longer installed here', () => {
    expect(isMovedToV4Feature('shyfter-api')).toBe(true);
    expect(isMovedToV4Feature('shyfter-api-old')).toBe(true);
    expect(isMovedToV4Feature('schedule')).toBe(false);
    expect(isMovedToV4Feature(undefined)).toBe(false);
    expect(isMovedToV4Feature(null)).toBe(false);
  });
});
