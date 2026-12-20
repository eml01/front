import { ErrorEvent, Event, EventHint } from '@sentry/types';
import { cleanup, render } from '@testing-library/react';
import React from 'react';

type SentryModule = typeof import('@sentry/react');
type SentryConfigModule = typeof import('@/sentry');

const sent: Event[] = [];

let Sentry: SentryModule;
let sentryConfig: SentryConfigModule;
let ErrorBoundary: React.FC<{ children: any }>;

const Crash: React.FC<{ thrown: unknown }> = ({ thrown }) => {
  throw thrown;
};

const ignoreReactDevelopmentRethrow = () => {
  let addEventListener = EventTarget.prototype.addEventListener as any;

  while (addEventListener.__sentry_original__) {
    addEventListener = addEventListener.__sentry_original__;
  }

  EventTarget.prototype.addEventListener = addEventListener;
  window.onerror = null;
};

const fakeJwt = (payload: Record<string, unknown>) => `header.${btoa(JSON.stringify(payload))}.signature`;

const SUPPORT_TOKEN = fakeJwt({
  user: {
    id: 1,
    email: 'support@shyfter.co',
    userName: 'Support Shyfter',
    role: 'ADMIN',
    customLevel: '500',
    pinCode: '1234',
  },
});

const renderCrash = async (thrown: unknown) => {
  const view = render(
    <ErrorBoundary>
      <Crash thrown={thrown} />
    </ErrorBoundary>,
  );
  await Sentry.flush(2000);

  return view;
};

beforeAll(() => {
  process.env.REACT_APP_SENTRY_DSN = 'https://public@sentry.invalid/1';
  process.env.REACT_APP_APP_URL = 'https://v3-app.shyfter.co';

  Sentry = require('@sentry/react');
  sentryConfig = require('@/sentry');
  ErrorBoundary = require('./ErrorBoundary').default;
  ignoreReactDevelopmentRethrow();

  const options = Sentry.getCurrentHub().getClient()!.getOptions();
  const beforeSend = options.beforeSend!;

  options.beforeSend = (event: ErrorEvent, hint: EventHint) => {
    const result = beforeSend(event, hint) as Event | null;
    if (result) {
      sent.push(result);
    }

    return null;
  };
});

beforeEach(() => {
  sent.length = 0;
  sessionStorage.clear();
  localStorage.clear();
  sentryConfig.resetSentryIdentity();
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

it('sends a render crash as a fatal event with the component stack and shows its id', async () => {
  const { getByText } = await renderCrash(new Error('boom'));

  expect(sent).toHaveLength(1);
  const [event] = sent;

  expect(event.level).toBe('fatal');
  expect(event.tags).toMatchObject({ error_boundary: 'root', impersonating: false });
  expect(String(event.contexts?.react?.componentStack)).toContain('Crash');
  expect(event.contexts?.error_boundary).toMatchObject({ thrownType: 'object', thrownConstructor: 'Error' });
  expect(event.exception?.values?.map((value) => value.type)).toEqual(
    expect.arrayContaining(['Error', 'React ErrorBoundary Error']),
  );
  expect(getByText(`Error ID: ${event.event_id}`)).toBeTruthy();
});

it('attaches the user, the account and the department to the event', async () => {
  sentryConfig.setSentryIdentity({
    userId: '42',
    email: 'manager@client.be',
    userName: 'Jane Doe',
    uiLanguage: 'fr',
    role: 'ADMIN',
    accountId: '7',
    accountName: 'Client SA',
    accountType: 'RESTAURANT',
    departmentId: '9',
    departmentName: 'Client Bruxelles',
    countryCode: 'BE',
    timezone: 'Europe/Brussels',
  });
  await renderCrash(new Error('boom with an identity'));

  const [event] = sent;

  expect(event.user).toMatchObject({ id: '42', email: 'manager@client.be', username: 'Jane Doe' });
  expect(event.tags).toMatchObject({
    role: 'ADMIN',
    account_id: '7',
    department_id: '9',
    country_code: 'BE',
    ui_language: 'fr',
    impersonating: false,
  });
  expect(event.contexts?.account).toMatchObject({
    name: 'Client SA',
    superAdminUrl: 'https://v3-app.shyfter.co/app/super-admin/accounts/7/9',
  });
  expect(event.contexts?.department).toMatchObject({ name: 'Client Bruxelles', timezone: 'Europe/Brussels' });
});

it('still sends a value thrown without being an Error', async () => {
  await renderCrash('plain string');

  expect(sent).toHaveLength(1);
  expect(sent[0].contexts?.error_boundary).toMatchObject({ thrownType: 'string', thrownConstructor: 'String' });
});

it('forgets the identity on logout', async () => {
  sentryConfig.setSentryIdentity({ userId: '42', accountId: '7', departmentId: '9' });
  sentryConfig.resetSentryIdentity();

  await renderCrash(new Error('boom after logout'));

  expect(sent[0].user).toBeUndefined();
  expect(sent[0].tags?.account_id).toBeUndefined();
});

it('during an impersonation, keeps the customer as the user and names the admin behind it', async () => {
  sentryConfig.setSentryIdentity({ userId: '42', email: 'manager@client.be', accountId: '7', departmentId: '9' });
  localStorage.setItem('accessToken', SUPPORT_TOKEN);
  sessionStorage.setItem('impersonateToken', 'customer-token');

  await renderCrash(new Error('boom while impersonating'));

  const [event] = sent;

  expect(event.user).toMatchObject({ id: '42', email: 'manager@client.be' });
  expect(event.tags).toMatchObject({
    impersonating: true,
    impersonator_id: '1',
    impersonator_email: 'support@shyfter.co',
  });
  expect(event.contexts?.impersonator).toEqual({
    id: '1',
    email: 'support@shyfter.co',
    userName: 'Support Shyfter',
    role: 'ADMIN',
    customLevel: '500',
  });
});

it('names no impersonator outside an impersonation', async () => {
  localStorage.setItem('accessToken', SUPPORT_TOKEN);

  await renderCrash(new Error('boom on an own session'));

  expect(sent[0].tags).toMatchObject({ impersonating: false });
  expect(sent[0].tags?.impersonator_id).toBeUndefined();
  expect(sent[0].contexts?.impersonator).toBeUndefined();
});
