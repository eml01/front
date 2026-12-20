/**
 * The body of an offer's edit (`PATCH offers/{id}`).
 *
 * The pricing body only carries the fields that hold a value, and the edit writes only the fields
 * it is sent: an option, a custom price or the onboarding taken off the offer was left out, kept
 * its old value, and the offer answered "Aucune modification". An edit sends every field, an
 * emptied one as what the offer reads for nothing.
 */
const EMPTIED_OFFER_FIELDS: Record<string, unknown> = {
  customPackPrice: null,
  extraFeatureIds: [],
  customFeaturePrices: {},
  customFeatureQuantities: {},
  totalUsers: null,
  // a total of users counts its extra packs; none left says the offer has none
  extraUsersPackQuantity: 0,
  onboardingPack: null,
  onboardingPrice: null,
  posQuotaScope: null,
};

export const offerEditBody = (pricingBody: Record<string, unknown>): Record<string, unknown> => ({
  ...EMPTIED_OFFER_FIELDS,
  ...pricingBody,
});
