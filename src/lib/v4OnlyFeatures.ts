/**
 * Accounting features the v4 app alone sells, by slug (`accounting_features.name`): the Shyfter API
 * v4, `shyfter-api`, sold and set up there.
 *
 * Hidden from the pricing screens (setup pricing, pricing simulator). Hiding changes nothing billed: a
 * pricing names its pack and its extras, and the backend reads a pack's features from the pack itself,
 * so the Pro pack still includes the v4. The integrations catalogue lists it as moved to the v4 (below).
 */
export const V4_ONLY_FEATURES: readonly string[] = ['shyfter-api'];

export const isV4OnlyFeature = (slug: string | null | undefined): boolean =>
  slug != null && V4_ONLY_FEATURES.includes(slug);

/**
 * Features the integrations catalogue lists but no longer installs: they are set up in the v4 app.
 * The Shyfter API v4, `shyfter-api`, and the API it replaces, `shyfter-api-old` (Lionel, 2026-12-04).
 * The backend lists only installable features, and `shyfter-api-old` is no longer installable
 * (2026-12-07): the v4 API's card is the one that sends customers to the v4. The card opens; its
 * detail says so and links to the v4 instead of installing. An account that already has one keeps
 * it: the backend is unchanged, and so are its configure and uninstall buttons.
 */
export const MOVED_TO_V4_FEATURES: readonly string[] = ['shyfter-api', 'shyfter-api-old'];

export const isMovedToV4Feature = (slug: string | null | undefined): boolean =>
  slug != null && MOVED_TO_V4_FEATURES.includes(slug);

/** What the pricing screens show of a list of features, each named by its slug. */
export const withoutV4OnlyFeatures = <T>(features: T[], slugOf: (feature: T) => string | null | undefined): T[] =>
  features.filter((feature) => !isV4OnlyFeature(slugOf(feature)));
