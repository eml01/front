import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';

/**
 * Whether a payroll partner owns the person's address and civil state, which are then edited in
 * its own tab instead of the profile's data. An account linked through EasyOnline keeps them in
 * the profile: the secretariat receives them from these fields, and its tab is read only, unlike
 * the legacy Easy Pay one.
 */
export const payrollPartnerOwnsAddress = (
  features: Parameters<typeof hasFeature>[0],
  hasAttentiaTab: boolean,
  linkedThroughEasyOnline: boolean,
): boolean =>
  hasAttentiaTab ||
  hasFeature(features, FeatureSlug.ACERTA_SYNC) ||
  (hasFeature(features, FeatureSlug.EASY_PAY_SYNC) && !linkedThroughEasyOnline);

/**
 * What EasyOnline cannot create a worker without: EasyPay's mandatory fields, plus the name and
 * the national number Shyfter requires on top.
 */
export const EASY_ONLINE_REQUIRED_FIELDS = [
  'firstName',
  'lastName',
  'birthDate',
  'civilState',
  'nationality',
  'nationalNumber',
  'addressLine1',
  'houseNumber',
  'zipCode',
  'city',
  'countryCode',
] as const;

/** EasyPay's maximum lengths: a longer value is refused by the secretariat. */
export const EASY_ONLINE_MAX_LENGTHS = {
  firstName: 35,
  lastName: 35,
  addressLine1: 30,
  houseNumber: 5,
  postBox: 5,
  zipCode: 10,
  city: 35,
  email: 60,
  phone: 20,
} as const;

export type EasyOnlineField = typeof EASY_ONLINE_REQUIRED_FIELDS[number] | keyof typeof EASY_ONLINE_MAX_LENGTHS;

/**
 * The marks a profile field carries on an account linked through EasyOnline: an asterisk and a
 * tooltip when the secretariat needs it, its maximum length as a hint. Nothing blocks the save.
 */
export const easyOnlineFieldMarks = (
  linkedThroughEasyOnline: boolean,
  field: EasyOnlineField,
  t: (key: string, options?: Record<string, unknown>) => string,
): { required?: true; tooltip?: string; extra?: string } => {
  if (!linkedThroughEasyOnline) {
    return {};
  }

  const maxLength = (EASY_ONLINE_MAX_LENGTHS as Record<string, number>)[field];

  return {
    ...((EASY_ONLINE_REQUIRED_FIELDS as readonly string[]).includes(field)
      ? { required: true as const, tooltip: t('EASY_ONLINE.PROFILE.REQUIRED_FIELD') }
      : {}),
    ...(maxLength ? { extra: t('EASY_ONLINE.PROFILE.MAX_LENGTH', { count: maxLength }) } : {}),
  };
};
