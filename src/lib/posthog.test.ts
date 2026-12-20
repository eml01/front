/**
 * Guard rail tests. These cover the acceptance criteria that must not depend on someone
 * remembering to check the network tab: no key means no SDK at all, impersonation means no event
 * ever, and identify carries the segmentation attributes and nothing personal.
 */

const mockPosthog = {
  init: jest.fn(),
  capture: jest.fn(),
  register: jest.fn(),
  identify: jest.fn(),
  group: jest.fn(),
  reset: jest.fn(),
};

jest.mock('posthog-js', () => ({ __esModule: true, default: mockPosthog }));

const IDENTITY = {
  userId: '4242',
  role: 'HR',
  accountId: '77',
  accountName: 'Café des Sports',
  accountType: 'HORECA',
  departmentId: '99',
  departmentName: 'Bruxelles',
  countryCode: 'BE',
  uiLanguage: 'fr',
  clockingsEnabled: true,
  accountCreatedAt: '2021-03-04T00:00:00.000Z',
};

/** Everything the dataLayer push sends and PostHog must never receive. */
const FORBIDDEN_PROPERTIES = [
  'email',
  'firstname',
  'lastname',
  'username',
  'userName',
  'avatar',
  'picture',
  'address',
  'fullAddress',
  'phone',
  'zip',
  'userhash',
];

// Loads a fresh copy of the module so the env is read again, then lets the dynamic import resolve.
async function loadAnalytics(key?: string, host?: string) {
  jest.resetModules();

  if (key) {
    process.env.REACT_APP_POSTHOG_KEY = key;
  } else {
    delete process.env.REACT_APP_POSTHOG_KEY;
  }

  if (host === undefined) {
    delete process.env.REACT_APP_POSTHOG_HOST;
  } else {
    process.env.REACT_APP_POSTHOG_HOST = host;
  }

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const analytics = require('./posthog');
  analytics.initAnalytics();
  await Promise.resolve();
  await Promise.resolve();

  return analytics;
}

describe('analytics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.sessionStorage.clear();
  });

  it('does not load the SDK at all without a key', async () => {
    const analytics = await loadAnalytics();

    analytics.identifyUser(IDENTITY);
    analytics.trackScreen('/app/dashboard');
    analytics.track('collaborator_tab_viewed', { tab: 'COUNTERS' });

    expect(mockPosthog.init).not.toHaveBeenCalled();
    expect(mockPosthog.capture).not.toHaveBeenCalled();
    expect(mockPosthog.identify).not.toHaveBeenCalled();
  });

  it('sends nothing while impersonating', async () => {
    window.sessionStorage.setItem('impersonateToken', 'support-token');

    const analytics = await loadAnalytics('phc_test');

    analytics.identifyUser(IDENTITY);
    analytics.trackScreen('/app/dashboard');
    analytics.track('schedule_view_changed', { view: 'WEEK' });

    expect(mockPosthog.init).not.toHaveBeenCalled();
    expect(mockPosthog.capture).not.toHaveBeenCalled();
    expect(mockPosthog.identify).not.toHaveBeenCalled();
  });

  it('stops sending as soon as impersonation starts, even once loaded', async () => {
    const analytics = await loadAnalytics('phc_test');
    expect(mockPosthog.init).toHaveBeenCalledTimes(1);

    window.sessionStorage.setItem('impersonateToken', 'support-token');
    analytics.track('schedule_view_changed', { view: 'WEEK' });

    expect(mockPosthog.capture).not.toHaveBeenCalled();
  });

  it('initialises with replay off and pageviews handled by the app', async () => {
    await loadAnalytics('phc_test');

    const [token, config] = mockPosthog.init.mock.calls[0];

    expect(token).toBe('phc_test');
    expect(config.api_host).toBe('https://eu.i.posthog.com');
    expect(config.disable_session_recording).toBe(true);
    expect(config.autocapture).toBe(true);
    expect(config.capture_pageview).toBe(false);
    expect(config.capture_pageleave).toBe(true);
    expect(config.person_profiles).toBe('identified_only');
    expect(config.mask_all_text).toBe(true);
    expect(config.mask_all_element_attributes).toBe(true);
  });

  it('identifies with the eight dictionary properties and nothing personal', async () => {
    const analytics = await loadAnalytics('phc_test');

    analytics.identifyUser(IDENTITY);

    const [distinctId, properties] = mockPosthog.identify.mock.calls[0];

    expect(distinctId).toBe('4242');
    expect(Object.keys(properties).sort()).toEqual([
      'account_created_at',
      'account_id',
      'account_type',
      'clockings_enabled',
      'country_code',
      'department_id',
      'role',
      'ui_language',
    ]);

    const sent = JSON.stringify(mockPosthog.identify.mock.calls.concat(mockPosthog.group.mock.calls));
    FORBIDDEN_PROPERTIES.forEach((property) => {
      expect(sent).not.toContain(property);
    });
  });

  it('puts the role on every event, not only on the person profile', async () => {
    const analytics = await loadAnalytics('phc_test');

    analytics.identifyUser(IDENTITY);

    expect(mockPosthog.register).toHaveBeenCalledWith({ role: 'HR', account_id: '77' });
  });

  it('registers a null role rather than undefined when the department has none', async () => {
    const analytics = await loadAnalytics('phc_test');

    analytics.identifyUser({ userId: '4242' });

    expect(mockPosthog.register).toHaveBeenCalledWith({ role: null, account_id: null });
  });

  it('attaches the account and department groups', async () => {
    const analytics = await loadAnalytics('phc_test');

    analytics.identifyUser(IDENTITY);

    expect(mockPosthog.group).toHaveBeenCalledWith('account', '77', {
      name: 'Café des Sports',
      account_type: 'HORECA',
      country_code: 'BE',
      created_at: '2021-03-04T00:00:00.000Z',
    });
    expect(mockPosthog.group).toHaveBeenCalledWith('department', '99', {
      name: 'Bruxelles',
      account_id: '77',
    });
  });

  // A scheme-less host makes the SDK post to a path relative to the current page, which is how
  // staging ended up requesting /app/hours/manage/week/eu.i.posthog.com/e/ and getting 405s.
  it.each([
    ['eu.i.posthog.com', 'https://eu.i.posthog.com'],
    ['https://eu.i.posthog.com', 'https://eu.i.posthog.com'],
    ['https://eu.i.posthog.com/', 'https://eu.i.posthog.com'],
    ['  eu.i.posthog.com  ', 'https://eu.i.posthog.com'],
    ['http://localhost:8000', 'http://localhost:8000'],
    ['', 'https://eu.i.posthog.com'],
  ])('normalises the host %p into %p', async (configured, expected) => {
    await loadAnalytics('phc_test', configured);

    expect(mockPosthog.init.mock.calls[0][1].api_host).toBe(expected);
  });

  it('stamps every event with the environment, since staging and production share one project', async () => {
    await loadAnalytics('phc_test');

    // jsdom serves the app on localhost.
    expect(mockPosthog.register).toHaveBeenCalledWith({ environment: 'local' });
  });

  it('sends a pageview carrying the normalised screen name', async () => {
    const analytics = await loadAnalytics('phc_test');

    analytics.trackScreen('/app/hours/manage/week/2026-08-06');

    expect(mockPosthog.register).toHaveBeenCalledWith({ screen_name: 'Planning - Semaine' });
    expect(mockPosthog.capture).toHaveBeenCalledWith('$pageview');
  });

  it('queues the events fired before the SDK chunk resolves', async () => {
    jest.resetModules();
    process.env.REACT_APP_POSTHOG_KEY = 'phc_test';

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const analytics = require('./posthog');

    analytics.initAnalytics();
    analytics.trackScreen('/app/dashboard');
    expect(mockPosthog.capture).not.toHaveBeenCalled();

    await Promise.resolve();
    await Promise.resolve();

    expect(mockPosthog.capture).toHaveBeenCalledWith('$pageview');
    expect(mockPosthog.register).toHaveBeenCalledWith({ screen_name: 'Dashboard' });
  });

  it('resets on logout so two accounts are not merged', async () => {
    const analytics = await loadAnalytics('phc_test');

    analytics.resetAnalytics();

    expect(mockPosthog.reset).toHaveBeenCalledTimes(1);
  });
});
