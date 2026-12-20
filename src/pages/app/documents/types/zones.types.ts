export type V4DocumentZoneType =
  | 'text'
  | 'date'
  | 'name'
  | 'function'
  | 'salary'
  | 'email'
  | 'company'
  | 'title'
  | 'checkbox'
  | 'signature'
  | 'initial'
  | 'free_text';

export type V4DocumentZoneRecipientRole = 'system' | 'admin' | 'signer';

export type V4DocumentZoneAlign = 'left' | 'center' | 'right';

export type V4DocumentZone = {
  id: number | null;
  page: number;
  type: V4DocumentZoneType;
  // normalized fractions of the page in [0,1], origin top-left
  x: number;
  y: number;
  width: number;
  height: number;
  dataKey: string | null;
  recipientRole: V4DocumentZoneRecipientRole;
  required: boolean;
  readOnly: boolean;
  font: string | null;
  fontSize: number | null;
  align: V4DocumentZoneAlign | null;
  defaultValue: string | null;
  meta: { [key: string]: unknown } | null;
};

export const ZONE_IMAGE_TYPES: V4DocumentZoneType[] = ['signature', 'initial'];

const DEFAULT_DATA_KEYS: { [type: string]: string } = {
  name: 'user_name',
  email: 'user_email',
  company: 'account_name',
  date: 'document_date',
};

export const isImageZone = (type: V4DocumentZoneType): boolean => ZONE_IMAGE_TYPES.indexOf(type) !== -1;

export const zoneSizeFor = (type: V4DocumentZoneType): { width: number; height: number } =>
  isImageZone(type)
    ? { width: 0.22, height: 0.08 }
    : type === 'checkbox'
    ? { width: 0.025, height: 0.018 }
    : { width: 0.25, height: 0.02 };

export const makeZone = (
  type: V4DocumentZoneType,
  page: number,
  x: number,
  y: number,
  dataKey?: string | null,
): V4DocumentZone => {
  const size = zoneSizeFor(type);

  const resolvedDataKey = dataKey !== undefined ? dataKey : DEFAULT_DATA_KEYS[type] || null;

  return {
    id: null,
    page,
    type,
    x: Math.min(Math.max(x, 0), 1 - size.width),
    y: Math.min(Math.max(y, 0), 1 - size.height),
    width: size.width,
    height: size.height,
    dataKey: resolvedDataKey,
    recipientRole: resolvedDataKey ? 'system' : 'signer',
    required: isImageZone(type),
    readOnly: false,
    font: null,
    fontSize: null,
    align: 'left',
    defaultValue: null,
    meta: null,
  };
};

export const findVariableLabel = (
  variables: { [group: string]: { [key: string]: string } } | null | undefined,
  dataKey: string | null | undefined,
): string | null => {
  if (!variables || !dataKey) {
    return null;
  }

  for (const group of Object.keys(variables)) {
    const label = variables[group]?.[dataKey];
    if (label) {
      return label;
    }
  }

  return null;
};
