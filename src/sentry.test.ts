import { isSyntheticRejectionEvent, maskSensitiveFields } from './sentry';

it('masks credentials in the bodies recorded by the replay and keeps the rest', () => {
  expect(
    maskSensitiveFields({
      email: 'manager@client.be',
      password: 'secret',
      user: { id: 42, pinCode: '1234', pin: '5678', shipping: 'kept' },
      token: 'jwt',
      tokens: [{ accessToken: 'a', refresh_token: 'r' }],
      apiKey: 'key',
      shifts: [{ id: 1, start: '08:00' }],
    }),
  ).toEqual({
    email: 'manager@client.be',
    password: '[Filtered]',
    user: { id: 42, pinCode: '[Filtered]', pin: '[Filtered]', shipping: 'kept' },
    token: '[Filtered]',
    tokens: '[Filtered]',
    apiKey: '[Filtered]',
    shifts: [{ id: 1, start: '08:00' }],
  });
});

it('leaves bodies that are not objects untouched', () => {
  expect(maskSensitiveFields('plain text')).toBe('plain text');
  expect(maskSensitiveFields(null)).toBeNull();
  expect(maskSensitiveFields([1, 'two'])).toEqual([1, 'two']);
});

it('flags the fake unhandledrejection events dispatched from outside the app', () => {
  expect(isSyntheticRejectionEvent(new CustomEvent('unhandledrejection'))).toBe(true);
  expect(isSyntheticRejectionEvent(new Event('unhandledrejection'))).toBe(true);
});

it('keeps real rejection reasons and other events', () => {
  expect(isSyntheticRejectionEvent(new Error('boom'))).toBe(false);
  expect(isSyntheticRejectionEvent(new Event('error'))).toBe(false);
  expect(isSyntheticRejectionEvent({ type: 'unhandledrejection', isTrusted: false })).toBe(false);
  expect(isSyntheticRejectionEvent('plain text')).toBe(false);
  expect(isSyntheticRejectionEvent(undefined)).toBe(false);
});
