/**
 * An offer's edit writes only the fields it is sent: what is taken off the offer has to be sent too.
 */

import { offerEditBody } from '@/pages/app/super-admin/accounting/pricing-migration/offerEditBody';

describe('offer edit body', () => {
  it('sends the fields taken off the offer as emptied', () => {
    expect(offerEditBody({ packId: 3, billingPeriod: 'monthly', includedUsers: 20 })).toEqual({
      packId: 3,
      billingPeriod: 'monthly',
      includedUsers: 20,
      customPackPrice: null,
      extraFeatureIds: [],
      customFeaturePrices: {},
      customFeatureQuantities: {},
      totalUsers: null,
      extraUsersPackQuantity: 0,
      onboardingPack: null,
      onboardingPrice: null,
      posQuotaScope: null,
    });
  });

  it('keeps the fields the pricing sets', () => {
    const body = offerEditBody({
      packId: 3,
      extraFeatureIds: [12],
      onboardingPack: 'premium',
      onboardingPrice: 49900,
      totalUsers: 40,
      extraUsersPackPrice: 3500,
    });

    expect(body.extraFeatureIds).toEqual([12]);
    expect(body.onboardingPack).toBe('premium');
    expect(body.onboardingPrice).toBe(49900);
    expect(body.totalUsers).toBe(40);
    expect(body.extraUsersPackPrice).toBe(3500);
    expect(body.extraUsersPackQuantity).toBe(0);
  });
});
