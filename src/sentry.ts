import * as Sentry from '@sentry/react';
import jwt_decode from 'jwt-decode';

// SCDynimacBridge: injected by Snapchat's in-app browser on iOS, not our code
const IGNORED_MESSAGES = ['ResizeObserver', 'Product Fruits', 'SCDynimacBridge'];

const isImpersonating = (): boolean => {
  try {
    return !!sessionStorage.getItem('impersonateToken');
  } catch (error) {
    return false;
  }
};

const impersonator = (): {
  id: string;
  email?: string;
  userName?: string;
  role?: string;
  customLevel?: string;
} | null => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    if (!accessToken) {
      return null;
    }

    const user = (jwt_decode(accessToken) as any)?.user;
    if (!user?.id) {
      return null;
    }

    return {
      id: String(user.id),
      email: user.email,
      userName: user.userName,
      role: user.role,
      customLevel: user.customLevel,
    };
  } catch (error) {
    return null;
  }
};

const SENSITIVE_KEY = /password|pin_?code|^pin$|token|secret|api_?key|authorization/i;

export const maskSensitiveFields = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(maskSensitiveFields);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, nested]) => [
        key,
        SENSITIVE_KEY.test(key) ? '[Filtered]' : maskSensitiveFields(nested),
      ]),
    );
  }

  return value;
};

/**
 * A real rejection is a trusted PromiseRejectionEvent and Sentry reports its `reason`. An untrusted
 * `unhandledrejection` is a fake one dispatched on window by something outside the app (most likely a
 * browser extension), with no reason and no stack, so there is nothing to debug.
 */
export const isSyntheticRejectionEvent = (exception: unknown): boolean =>
  typeof Event !== 'undefined' &&
  exception instanceof Event &&
  exception.type === 'unhandledrejection' &&
  !exception.isTrusted;

Sentry.init({
  dsn: process.env.REACT_APP_SENTRY_DSN,
  environment: process.env.REACT_APP_ENV,
  release: process.env.REACT_APP_SENTRY_RELEASE,
  attachStacktrace: true,
  normalizeDepth: 10,
  integrations: [
    new Sentry.Replay({
      maskAllText: false,
      blockAllMedia: false,
      networkDetailAllowUrls: [process.env.REACT_APP_API_URL, process.env.REACT_APP_API_URL_V4].filter(
        (url): url is string => !!url,
      ),
      beforeAddRecordingEvent: (event) => {
        if (event.data.tag === 'performanceSpan') {
          const network = (event.data.payload as any)?.data;
          if (network?.request?.body !== undefined) {
            network.request.body = maskSensitiveFields(network.request.body);
          }
          if (network?.response?.body !== undefined) {
            network.response.body = maskSensitiveFields(network.response.body);
          }
        }

        return event;
      },
    }),
    new Sentry.BrowserTracing(),
  ],
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
  beforeSend(event, hint) {
    if (isSyntheticRejectionEvent(hint?.originalException)) {
      return null;
    }

    const message = event?.message || event?.exception?.values?.[0]?.value || event?.exception?.values?.[0]?.type || '';

    if (IGNORED_MESSAGES.some((ignored) => message.includes(ignored))) {
      return null;
    }

    const impersonating = isImpersonating();
    event.tags = { ...event.tags, impersonating };

    const impersonatedBy = impersonating ? impersonator() : null;
    if (impersonatedBy) {
      event.tags = {
        ...event.tags,
        impersonator_id: impersonatedBy.id,
        impersonator_email: impersonatedBy.email,
      };
      event.contexts = { ...event.contexts, impersonator: impersonatedBy };
    }

    return event;
  },
});

export interface SentryIdentity {
  userId: string;
  email?: string | null;
  userName?: string | null;
  uiLanguage?: string | null;
  role?: string | null;
  accountId?: string | null;
  accountName?: string | null;
  accountType?: string | null;
  departmentId?: string | null;
  departmentName?: string | null;
  countryCode?: string | null;
  timezone?: string | null;
}

export const setSentryIdentity = (identity: SentryIdentity): void => {
  Sentry.setUser({
    id: identity.userId,
    email: identity.email || undefined,
    username: identity.userName || undefined,
  });

  Sentry.setTags({
    role: identity.role || undefined,
    account_id: identity.accountId || undefined,
    department_id: identity.departmentId || undefined,
    country_code: identity.countryCode || undefined,
    ui_language: identity.uiLanguage || undefined,
  });

  Sentry.setContext('account', {
    id: identity.accountId,
    name: identity.accountName,
    type: identity.accountType,
    superAdminUrl:
      identity.accountId && identity.departmentId
        ? `${process.env.REACT_APP_APP_URL}/app/super-admin/accounts/${identity.accountId}/${identity.departmentId}`
        : null,
  });

  Sentry.setContext('department', {
    id: identity.departmentId,
    name: identity.departmentName,
    role: identity.role,
    countryCode: identity.countryCode,
    timezone: identity.timezone,
  });
};

export const resetSentryIdentity = (): void => {
  Sentry.configureScope((scope) => scope.clear());
};
