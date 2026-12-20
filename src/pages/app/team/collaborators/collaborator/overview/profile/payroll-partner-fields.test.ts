import { FeatureSlug } from '@/types/feature-slugs.generated';
import { easyOnlineFieldMarks, payrollPartnerOwnsAddress } from './payroll-partner-fields';

const features = (...slugs: string[]) => ({ old: [], new: slugs.map((slug) => ({ slug })) } as any);

describe('payrollPartnerOwnsAddress', () => {
  it('leaves the address and civil state to the legacy Easy Pay tab', () => {
    expect(payrollPartnerOwnsAddress(features(FeatureSlug.EASY_PAY_SYNC), false, false)).toBe(true);
  });

  it('keeps them in the profile of an account linked through EasyOnline', () => {
    expect(payrollPartnerOwnsAddress(features(FeatureSlug.EASY_PAY_SYNC), false, true)).toBe(false);
  });

  it('still leaves them to Acerta and Attentia', () => {
    expect(payrollPartnerOwnsAddress(features(FeatureSlug.ACERTA_SYNC), false, true)).toBe(true);
    expect(payrollPartnerOwnsAddress(features(), true, true)).toBe(true);
  });
});

describe('easyOnlineFieldMarks', () => {
  const t = (key: string, options?: Record<string, unknown>) => (options ? `${key}:${options.count}` : key);

  it('marks nothing on an account not linked through EasyOnline', () => {
    expect(easyOnlineFieldMarks(false, 'birthDate', t)).toEqual({});
    expect(easyOnlineFieldMarks(false, 'firstName', t)).toEqual({});
  });

  it('marks a field the secretariat needs as required, with its tooltip', () => {
    expect(easyOnlineFieldMarks(true, 'nationalNumber', t)).toEqual({
      required: true,
      tooltip: 'EASY_ONLINE.PROFILE.REQUIRED_FIELD',
    });
  });

  it('adds the maximum length as a hint', () => {
    expect(easyOnlineFieldMarks(true, 'addressLine1', t)).toEqual({
      required: true,
      tooltip: 'EASY_ONLINE.PROFILE.REQUIRED_FIELD',
      extra: 'EASY_ONLINE.PROFILE.MAX_LENGTH:30',
    });
  });

  it('only hints the length of an optional field', () => {
    expect(easyOnlineFieldMarks(true, 'email', t)).toEqual({ extra: 'EASY_ONLINE.PROFILE.MAX_LENGTH:60' });
    expect(easyOnlineFieldMarks(true, 'postBox', t)).toEqual({ extra: 'EASY_ONLINE.PROFILE.MAX_LENGTH:5' });
  });
});
