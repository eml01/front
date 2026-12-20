import { useAppState } from '@/hooks/use-app-state';
import { useAuthState } from '@/hooks/use-auth-state';

/** The roles told about the V4: the ones who plan and manage. */
const ROLES = ['ADMIN', 'PLANNING', 'HR'];

/** A week, how long « Plus tard » and the banner's cross put the V4 aside. */
export const LATER_MS = 7 * 24 * 60 * 60 * 1000;

export const v4Url = () =>
  window.location.hostname.includes('staging') ? 'https://staging-app.shyfter.com' : 'https://app.shyfter.com';

export const openV4 = () => window.open(v4Url(), '_blank', 'noopener,noreferrer');

/** `?v4preview=1` shows the V4's popup and banner anyway, to try them. */
export const isV4Preview = () => new URLSearchParams(window.location.search).get('v4preview') === '1';

/**
 * Who is told about the V4: every account's admins, planners and HR (the
 * invited accounts' list ended 2026-12-17), never while impersonating.
 * `key` names what each viewer put aside, per user.
 */
export const useV4Audience = (name: string) => {
  const { activeDepartment } = useAppState();
  const { userDetails, impersonate } = useAuthState();
  const invited = ROLES.includes(activeDepartment?.role ?? '') && !impersonate;

  return { invited, key: `${name}:${userDetails?.id ?? 'anonymous'}` };
};

export type Stored = { dismissed?: boolean; laterUntil?: number };

export const read = (key: string): Stored => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') as Stored;
  } catch {
    return {};
  }
};

export const write = (key: string, value: Stored) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // a blocked storage only shows it again
  }
};

/** The viewer put it aside: for good, or for a while still running. */
export const isWaiting = (key: string) => {
  const stored = read(key);
  return stored.dismissed === true || (stored.laterUntil ?? 0) > Date.now();
};
