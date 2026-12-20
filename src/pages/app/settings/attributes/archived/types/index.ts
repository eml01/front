export type ArchivedResourceField = {
  id: string;
  resourceId: string;
  name: string;
  label: string | null;
  resourceType: string | null;
  mandatory: boolean;
  locked: boolean | null;
  format: string | null;
  showApp: boolean;
};

export type ArchivedAttributeField = {
  id: string;
  name: string | null;
  value: string | null;
};

type ArchivedAttributeBase = {
  id: string;
  archived: true;
  name: string | null;
  color: string | null;
  code: string | null;
  codeType: number | null;
  qrcode: string | null;
  comment: string | null;
  clocking: boolean;
  clockingMandatory: boolean;
  image: string | null;
  fields: ArchivedAttributeField[];
  users: string | null;
};

export type ArchivedAttribute = ArchivedAttributeBase & {
  lat?: string | null;
  lng?: string | null;
  address?: string | null;
  vehicleName?: string | null;
  vehicleDescription?: string | null;
  materialBrand?: string | null;
  materialModel?: string | null;
};

export type ArchivedResource = {
  id: string;
  name: string;
  accountId: string;
  displayWhenFreeClocking: boolean;
  showApp: boolean;
  resourceType: 'PLACE' | 'TOOL' | 'GENERIC' | null;
  archived: boolean;
  fields: ArchivedResourceField[];
  attributesCount: number;
};

export type PaginationMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
  path: string;
  links: Array<{ url: string | null; label: string; active: boolean }>;
};

export type PaginationLinks = {
  first: string;
  last: string;
  prev: string | null;
  next: string | null;
};

export type PaginatedResponse<T> = {
  data: T[];
  links: PaginationLinks;
  meta: PaginationMeta;
};
