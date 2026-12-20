import { IUser } from '@/types/user.model';

/**
 * Restrictions a partner agency applies to the file of a collaborator it
 * manages. Resolved by the backend per person (a client can have its own staff
 * and agency-managed people side by side) and sent with the user, so no extra
 * request is needed.
 *
 * Everything is empty for anybody no agency manages, which keeps the call sites
 * free of null checks.
 */
export interface IManagedProfileRestrictions {
  /** Tab keys to hide, in the backend's snake_case vocabulary. */
  hidden_tabs?: string[];
  /** Profile field groups to hide: identity, address, banking. */
  hidden_field_groups?: string[];
  /** Params hidden from the file, whose stored value keeps applying. */
  hidden_params?: string[];
  /** Params forced to a value, whatever the saved one is. */
  forced_params?: Record<string, boolean | number | string>;
  /** Access role imposed on the person, as a role name. */
  forced_role?: string | null;
  /** Where to land when the requested tab is hidden. */
  landing?: string | null;
}

/**
 * Backend tab key -> the keys the collaborator page uses for its tabs. Several
 * spellings on purpose: the Drive tab is DRIVE in the desktop panes and
 * SHYFTER_DRIVE in the narrow layout, and both must be covered.
 */
const TAB_KEYS: Record<string, string[]> = {
  dashboard: ['DASHBOARD'],
  activity: ['ACTIVITY'],
  reports: ['REPORTS'],
  drive: ['DRIVE', 'SHYFTER_DRIVE'],
  counters: ['COUNTERS'],
  dimona: ['DIMONA'],
  notes: ['NOTES'],
  profile: ['PROFILE'],
};

export const FIELD_GROUP_IDENTITY = 'identity';
export const FIELD_GROUP_ADDRESS = 'address';
export const FIELD_GROUP_BANKING = 'banking';

const restrictionsOf = (user?: IUser | null): IManagedProfileRestrictions =>
  ((user as any)?.restrictions as IManagedProfileRestrictions) || {};

/** Tabs to hide on this collaborator's file, as page-level keys. */
export const hiddenTabs = (user?: IUser | null): string[] =>
  (restrictionsOf(user).hidden_tabs || []).flatMap((key) => TAB_KEYS[key] || [key.toUpperCase()]);

/** Is this tab hidden for this collaborator? */
export const isTabHidden = (user: IUser | null | undefined, tabKey: string): boolean =>
  hiddenTabs(user).includes(tabKey.toUpperCase());

/** Is this sub-tab of the profile hidden? Sub-tabs keep the backend keys. */
export const isSubTabHidden = (user: IUser | null | undefined, subTabKey: string): boolean =>
  (restrictionsOf(user).hidden_tabs || []).includes(subTabKey);

/** Is this group of profile fields hidden? */
export const isFieldGroupHidden = (user: IUser | null | undefined, group: string): boolean =>
  (restrictionsOf(user).hidden_field_groups || []).includes(group);

/** Params forced by the managing agencies, to hide and to override on save. */
export const forcedParams = (user?: IUser | null): Record<string, boolean | number | string> =>
  restrictionsOf(user).forced_params || {};

/** V3/Outsource role name -> the id the access-level select uses. */
const ROLE_IDS: Record<string, string> = {
  admin: '1',
  planning: '2',
  user: '3',
  hr: '4',
};

/**
 * Access role the managing agencies impose, as the id of the select, or null
 * when the client stays free to choose.
 */
export const forcedRoleId = (user?: IUser | null): string | null => {
  const role = restrictionsOf(user).forced_role;

  return role ? ROLE_IDS[role] || null : null;
};

/** Is this param forced, hence not to be offered to the user? */
export const isParamForced = (user: IUser | null | undefined, param: string): boolean =>
  Object.prototype.hasOwnProperty.call(forcedParams(user), param);

/**
 * Is this param hidden by the managing agencies? Unlike a forced param the
 * stored value keeps applying: the backend drops the key from save requests.
 */
export const isParamHidden = (user: IUser | null | undefined, param: string): boolean =>
  (restrictionsOf(user).hidden_params || []).includes(param);

/**
 * Tab to land on when the requested one is hidden. Falls back to the profile,
 * the only tab no agency hides today.
 */
export const landingTab = (user?: IUser | null): string => {
  const landing = restrictionsOf(user).landing;
  if (!landing) {
    return 'PROFILE';
  }

  return (TAB_KEYS[landing.split('/')[0]] || ['PROFILE'])[0].toUpperCase();
};

/** Sub-tab of the landing route, when the agency pinned one. */
export const landingSubTab = (user?: IUser | null): string | null => {
  const landing = restrictionsOf(user).landing;
  const parts = landing ? landing.split('/') : [];

  return parts.length > 1 ? parts[1] : null;
};
