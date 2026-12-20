/**
 * Guard rail tests for the Matomo traffic tag: off without configuration, nothing while
 * impersonating, no query string, and a user id that is hashed exactly like the V4 app's.
 */
import { webcrypto } from 'crypto';
import { TextEncoder } from 'util';

type MatomoModule = typeof import('./matomo');

/** Unsigned JWT carrying the `user` claim, jwt-decode only reads it. */
function makeJwt(user: Record<string, unknown>): string {
  const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ user })}.signature`;
}

function load(env: { url?: string; siteId?: string } = {}): MatomoModule {
  process.env.REACT_APP_MATOMO_URL = env.url === undefined ? 'https://matomo.test/' : env.url;
  process.env.REACT_APP_MATOMO_SITE_ID = env.siteId === undefined ? '3' : env.siteId;
  let mod: MatomoModule | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    mod = require('./matomo');
  });
  return mod as MatomoModule;
}

function paq(): unknown[][] {
  return (window as Window & { _paq?: unknown[][] })._paq || [];
}

beforeAll(() => {
  Object.defineProperty(window, 'crypto', { value: webcrypto, configurable: true });
  Object.defineProperty(window, 'TextEncoder', { value: TextEncoder, configurable: true });
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  delete (window as Window & { _paq?: unknown[][] })._paq;
  document.querySelectorAll('script[src*="matomo"]').forEach((s) => s.remove());
});

it('loads nothing without a URL and a site id', async () => {
  const matomo = load({ siteId: '' });
  matomo.initMatomo();
  matomo.trackMatomoPage('/app/hours');
  await matomo.matomoSettled();

  expect(document.querySelector('script[src*="matomo"]')).toBeNull();
  expect(paq()).toEqual([]);
});

it('loads nothing while impersonating', async () => {
  sessionStorage.setItem('impersonateToken', 'token');
  const matomo = load();
  matomo.initMatomo();
  matomo.trackMatomoPage('/app/hours');
  await matomo.matomoSettled();

  expect(document.querySelector('script[src*="matomo"]')).toBeNull();
  expect(paq()).toEqual([]);
});

it('loads the tracker cookieless and counts the first view, sent before init', async () => {
  localStorage.setItem('accessToken', makeJwt({ id: 42, email: 'ana@shyfter.co' }));
  const matomo = load();
  // <TrackScreen />'s effect runs before Root's
  matomo.trackMatomoPage('/app/hours/manage/week');
  matomo.initMatomo();
  await matomo.matomoSettled();

  expect(document.querySelector<HTMLScriptElement>('script[src*="matomo"]')?.src).toBe('https://matomo.test/matomo.js');
  expect(paq()).toEqual([
    ['disableCookies'],
    ['setTrackerUrl', 'https://matomo.test/matomo.php'],
    ['setSiteId', '3'],
    ['setCustomUrl', `${window.location.origin}/app/hours/manage/week`],
    ['setDocumentTitle', document.title],
    // `echo -n 42 | shasum -a 256`, the same value the V4 app sends
    ['setUserId', '73475cb40a568e8da8a045ced110137e159f890ac4da883b6b17dc651b3a8049'],
    ['trackPageView'],
  ]);
  expect(JSON.stringify(paq())).not.toContain('shyfter.co');
});

it('sends the previous page as referrer and no user id once signed out', async () => {
  const matomo = load();
  matomo.initMatomo();
  matomo.trackMatomoPage('/login');
  matomo.trackMatomoPage('/register');
  await matomo.matomoSettled();

  expect(paq()).toContainEqual(['setReferrerUrl', `${window.location.origin}/login`]);
  expect(paq()).toContainEqual(['resetUserId']);
  expect(paq().some(([command]) => command === 'setUserId')).toBe(false);
});

it("tags the visit with the client's account and department, by name and id", async () => {
  localStorage.setItem('accessToken', makeJwt({ id: 42 }));
  const matomo = load();
  matomo.trackMatomoPage('/app/hours/manage/week'); // leaves before the department is known
  matomo.initMatomo();
  matomo.setMatomoDepartment({
    accountId: 77,
    accountName: 'Café des Sports',
    departmentId: '99',
    departmentName: 'Bruxelles',
  });
  await matomo.matomoSettled();

  expect(paq().slice(-3)).toEqual([
    ['setCustomDimension', 1, 'Café des Sports (#77)'],
    ['setCustomDimension', 2, 'Bruxelles (#99)'],
    ['ping'],
  ]);
});

it('falls back on the id alone and sends no ping before the first view', async () => {
  const matomo = load();
  matomo.initMatomo();
  matomo.setMatomoDepartment({ accountId: '77', accountName: null, departmentId: '99', departmentName: '' });
  await matomo.matomoSettled();

  expect(paq()).toContainEqual(['setCustomDimension', 1, '#77']);
  expect(paq()).toContainEqual(['setCustomDimension', 2, '#99']);
  expect(paq()).not.toContainEqual(['ping']);
});

it('clears the account and department once signed out', async () => {
  const matomo = load();
  matomo.initMatomo();
  matomo.trackMatomoPage('/login');
  await matomo.matomoSettled();

  expect(paq()).toContainEqual(['deleteCustomDimension', 1]);
  expect(paq()).toContainEqual(['deleteCustomDimension', 2]);
});
