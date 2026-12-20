import jwt_decode from 'jwt-decode';

/**
 * Matomo traffic tracking, on the self-hosted analytics.shyfter.com. Nothing else in the app
 * touches `window._paq`.
 *
 * Its only job is to compare the traffic of this app with the new V4 app, each one a separate
 * Matomo website, and to follow people moving from one to the other. So:
 *  - no URL or site id, no tracking. Both are set in production only, staging stays clean.
 *  - cookieless (`disableCookies`), so no consent banner is needed.
 *  - one page view per pathname (the same rule as <TrackScreen />), never the query string, which
 *    can carry tokens.
 *  - the visitor id is the SHA-256 of the user id, exactly as the V4 app computes it, so the same
 *    person is recognised in both. Never an email or a name.
 *  - nothing while impersonating, checked at init and again before every page view.
 */

type MatomoCommand = [string, ...unknown[]];

const IMPERSONATE_TOKEN_KEY = 'impersonateToken';

/**
 * Custom dimension ids, the same on the V3 and V4 Matomo sites: which client uses which app.
 * Company and department names only, never a person's.
 */
const MATOMO_DIMENSIONS = { account: 1, department: 2 };

const MATOMO_URL = (process.env.REACT_APP_MATOMO_URL || '').trim().replace(/\/+$/, '');
const MATOMO_SITE_ID = (process.env.REACT_APP_MATOMO_SITE_ID || '').trim();

let initialized = false;
let chain: Promise<void> = Promise.resolve();
let previousPageUrl: string | undefined;

function queue(): MatomoCommand[] {
  const w = window as Window & { _paq?: MatomoCommand[] };
  if (!w._paq) {
    w._paq = [];
  }
  return w._paq;
}

function isImpersonating(): boolean {
  try {
    return !!window.sessionStorage.getItem(IMPERSONATE_TOKEN_KEY);
  } catch (error) {
    // Storage unavailable: assume the worst and stay silent.
    return true;
  }
}

/** The signed-in user's id, read from the token like the rest of the app does. */
function currentUserId(): string | null {
  try {
    const token = window.localStorage.getItem('accessToken');
    if (!token) {
      return null;
    }
    const id = (jwt_decode(token) as { user?: { id?: string | number } })?.user?.id;
    return id === undefined || id === null ? null : String(id);
  } catch (error) {
    return null;
  }
}

/** Hex SHA-256 of the user id. Must stay identical to `matomoUserId` in the V4 app. */
export async function matomoUserId(userId: string): Promise<string> {
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(userId));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function initMatomo(): void {
  if (initialized || !MATOMO_URL || !MATOMO_SITE_ID || isImpersonating()) {
    return;
  }
  initialized = true;

  const paq = queue();
  paq.push(['disableCookies']);
  paq.push(['setTrackerUrl', `${MATOMO_URL}/matomo.php`]);
  paq.push(['setSiteId', MATOMO_SITE_ID]);

  const script = document.createElement('script');
  script.async = true;
  script.src = `${MATOMO_URL}/matomo.js`;
  document.head.appendChild(script);
}

/** One page view; called by <TrackScreen /> on every pathname change. */
export function trackMatomoPage(pathname: string): void {
  if (!MATOMO_URL || !MATOMO_SITE_ID) {
    return;
  }
  const userId = currentUserId();
  const url = `${window.location.origin}${pathname}`;

  // Chained so views keep their navigation order although the hash is async. `initialized` is read
  // inside: <TrackScreen />'s first effect runs before Root's, which calls initMatomo().
  chain = chain
    .then(async () => {
      if (!initialized || isImpersonating()) {
        return;
      }
      const hashed = userId ? await matomoUserId(userId) : null;
      const paq = queue();
      if (previousPageUrl) {
        paq.push(['setReferrerUrl', previousPageUrl]);
      }
      paq.push(['setCustomUrl', url]);
      paq.push(['setDocumentTitle', document.title]);
      if (hashed) {
        paq.push(['setUserId', hashed]);
      } else {
        // Signed out: the next visitor on this machine is nobody's account.
        paq.push(['resetUserId']);
        paq.push(['deleteCustomDimension', MATOMO_DIMENSIONS.account]);
        paq.push(['deleteCustomDimension', MATOMO_DIMENSIONS.department]);
      }
      paq.push(['trackPageView']);
      previousPageUrl = url;
    })
    .catch(() => {
      // Analytics is never worth an exception.
    });
}

export interface MatomoDepartment {
  accountId?: string | number | null;
  accountName?: string | null;
  departmentId?: string | number | null;
  departmentName?: string | null;
}

/** "Name (#id)": the name to read, the id because names repeat and change. */
function dimensionLabel(name: string | null | undefined, id: string | number): string {
  return name ? `${name} (#${id})` : `#${id}`;
}

/**
 * The active department, called each time it changes: later views carry its account and
 * department. The first view usually leaves before the department is known, so a ping hands the
 * visit its account.
 */
export function setMatomoDepartment(department: MatomoDepartment): void {
  if (!MATOMO_URL || !MATOMO_SITE_ID) {
    return;
  }
  const { accountId, accountName, departmentId, departmentName } = department;

  chain = chain
    .then(() => {
      if (!initialized || isImpersonating()) {
        return;
      }
      const paq = queue();
      if (accountId !== null && accountId !== undefined && accountId !== '') {
        paq.push(['setCustomDimension', MATOMO_DIMENSIONS.account, dimensionLabel(accountName, accountId)]);
      }
      if (departmentId !== null && departmentId !== undefined && departmentId !== '') {
        paq.push(['setCustomDimension', MATOMO_DIMENSIONS.department, dimensionLabel(departmentName, departmentId)]);
      }
      if (previousPageUrl) {
        paq.push(['ping']);
      }
    })
    .catch(() => {
      // Analytics is never worth an exception.
    });
}

/** Test hook: wait for the queued views. */
export function matomoSettled(): Promise<void> {
  return chain;
}
