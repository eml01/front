import type { PostHog } from 'posthog-js';
import { screenName } from './screenName';

/**
 * Single entry point for product analytics. Nothing else in the app imports `posthog-js`
 * directly, so the kill switch and the guard rails live in one place.
 *
 * Three rules drive everything here:
 *  - no key, no analytics. Without REACT_APP_POSTHOG_KEY the SDK is never even downloaded and
 *    every function below is a silent no-op, so a local or preview build stays clean.
 *  - no tracking while impersonating. Support sessions must never pollute a customer's data, so
 *    the impersonation token is checked at init and again before every single event, in case
 *    impersonation starts after the SDK was loaded.
 *  - analytics never breaks the app, and never slows it down. The SDK is 78 KB gzipped and is
 *    imported dynamically, so it lands in its own chunk instead of the critical path. Events
 *    fired before it resolves are queued, not lost.
 */

const IMPERSONATE_TOKEN_KEY = 'impersonateToken';

const DEFAULT_POSTHOG_HOST = 'https://eu.i.posthog.com';

/**
 * A host without its scheme is a relative URL, so the SDK would post to
 * `https://staging-v3-app.shyfter.co/app/hours/manage/week/eu.i.posthog.com/e/` and every request
 * would come back 405. Cheap to guard, and the variable is typed by hand in Doppler.
 */
function normalizeHost(host: string | undefined): string {
  const trimmed = (host || '').trim();

  if (!trimmed) {
    return DEFAULT_POSTHOG_HOST;
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  return withScheme.replace(/\/+$/, '');
}

const POSTHOG_KEY = process.env.REACT_APP_POSTHOG_KEY;
const POSTHOG_HOST = normalizeHost(process.env.REACT_APP_POSTHOG_HOST);

/** The eight segmentation attributes of the property dictionary. No personal data. */
export interface AnalyticsIdentity {
  userId: number | string;
  role?: string | null;
  accountId?: number | string | null;
  accountName?: string | null;
  accountType?: string | null;
  departmentId?: number | string | null;
  departmentName?: string | null;
  countryCode?: string | null;
  uiLanguage?: string | null;
  clockingsEnabled?: boolean | null;
  /** ISO 8601, formatted by the caller. */
  accountCreatedAt?: string | null;
}

export type AnalyticsProperties = { [key: string]: string | number | boolean | null | undefined };

let client: PostHog | null = null;
let loading = false;
let pending: (() => void)[] = [];

/**
 * Staging and production send to the same PostHog project, so every event has to say where it
 * came from, otherwise the two datasets are indistinguishable. Derived from the hostname rather
 * than a new variable, so there is nothing to forget in Doppler. PostHog also captures `$host`
 * on its own, this is just the readable version to filter on.
 */
function currentEnvironment(): string {
  try {
    const host = window.location.hostname;

    if (host === 'v3-app.shyfter.co') {
      return 'production';
    }
    if (host.indexOf('staging') !== -1) {
      return 'staging';
    }
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'local';
    }
    return 'other';
  } catch (error) {
    return 'unknown';
  }
}

function isImpersonating(): boolean {
  try {
    return !!window.sessionStorage.getItem(IMPERSONATE_TOKEN_KEY);
  } catch (error) {
    // Storage unavailable: assume the worst and stay silent.
    return true;
  }
}

/**
 * Runs an SDK call, or parks it until the SDK resolves. Dropped outright when analytics is off,
 * and the impersonation guard is re-evaluated when the call actually runs, not when it is queued.
 */
function enqueue(action: (posthog: PostHog) => void): void {
  if (!client && !loading) {
    return;
  }

  const run = () => {
    if (!client || isImpersonating()) {
      return;
    }
    try {
      action(client);
    } catch (error) {
      // Analytics is never worth an exception.
    }
  };

  if (client) {
    run();
  } else {
    pending.push(run);
  }
}

export function initAnalytics(): void {
  const key = POSTHOG_KEY;

  if (client || loading || !key || isImpersonating()) {
    return;
  }

  loading = true;

  import('posthog-js')
    .then((module) => {
      const posthog = module.default;

      posthog.init(key, {
        api_host: POSTHOG_HOST,
        autocapture: true,
        // Pageviews are sent by <TrackScreen /> so they carry the normalised screen name.
        capture_pageview: false,
        // Unconditional, otherwise it would follow capture_pageview and never fire.
        capture_pageleave: true,
        // Replay films screens full of our customers' employee data. Separate project, and it
        // starts with compliance, not with technique.
        disable_session_recording: true,
        // No person profile for anonymous visitors, it only inflates the billed volume.
        person_profiles: 'identified_only',
        // Autocapture keeps the element structure but neither its text nor its attributes.
        mask_all_text: true,
        mask_all_element_attributes: true,
      });

      posthog.register({ environment: currentEnvironment() });

      client = posthog;

      const queued = pending;
      pending = [];
      queued.forEach((run) => run());
    })
    .catch(() => {
      // Chunk failed to load or the SDK threw on init: stay off for the rest of the session.
      loading = false;
      pending = [];
    });
}

export function identifyUser(identity: AnalyticsIdentity): void {
  if (!identity.userId) {
    return;
  }

  enqueue((posthog) => {
    // Also carried by every event, not only by the person profile. Two reasons: a person property
    // holds the *current* role, so a promotion would silently rewrite the past, and an event
    // property lets any breakdown, autocaptured clicks included, split by role without going
    // through person profiles at all. Role is the central question this whole thing answers.
    posthog.register({ role: identity.role || null, account_id: identity.accountId || null });

    posthog.identify(String(identity.userId), {
      role: identity.role,
      account_id: identity.accountId,
      account_type: identity.accountType,
      department_id: identity.departmentId,
      country_code: identity.countryCode,
      ui_language: identity.uiLanguage,
      clockings_enabled: identity.clockingsEnabled,
      account_created_at: identity.accountCreatedAt,
    });

    if (identity.accountId !== null && identity.accountId !== undefined) {
      posthog.group('account', String(identity.accountId), {
        name: identity.accountName,
        account_type: identity.accountType,
        country_code: identity.countryCode,
        created_at: identity.accountCreatedAt,
      });
    }

    if (identity.departmentId !== null && identity.departmentId !== undefined) {
      posthog.group('department', String(identity.departmentId), {
        name: identity.departmentName,
        account_id: identity.accountId,
      });
    }
  });
}

export function trackScreen(pathname: string): void {
  const name = screenName(pathname);

  enqueue((posthog) => {
    // Registered rather than passed as a one-off property: every later event, autocaptured clicks
    // included, then carries the screen it happened on. The raw pathname holds ids and dates and
    // would be useless to group by.
    posthog.register({ screen_name: name });
    posthog.capture('$pageview');
  });
}

export function track(event: string, properties?: AnalyticsProperties): void {
  enqueue((posthog) => {
    posthog.capture(event, properties);
  });
}

/**
 * Called on logout. Without it two users signing in one after the other on the same machine are
 * merged into a single person.
 */
export function resetAnalytics(): void {
  pending = [];

  if (!client) {
    return;
  }

  try {
    client.reset();
  } catch (error) {
    // Analytics is never worth an exception.
  }
}
