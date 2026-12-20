import axios from 'axios';
import api from '@/api';
import apiV3 from '@/api/v3';
import { AccountingFeature, InstalledFeature, OutsourceAgency } from './types';

const BASE = `${process.env.REACT_APP_API_URL}/v3/accounting`;

export type FeatureFieldsContext = 'install' | 'update' | 'settings';

/**
 * The whole catalogue, the Shyfter API v4 included: its card says it is set up in the v4 and links
 * there, it never installs from here (lib/v4OnlyFeatures).
 */
export const fetchAllFeatures = (
  departmentId: number | string,
  category?: string,
  context?: FeatureFieldsContext,
): Promise<AccountingFeature[]> =>
  axios
    .get(`${BASE}/features/all`, { params: { departmentId, category, context } })
    .then(({ data }) => data as AccountingFeature[]);

export const fetchInstalledFeatures = (departmentId: number | string): Promise<InstalledFeature[]> =>
  axios
    .get(`${BASE}/features/installed`, { params: { departmentId } })
    .then(({ data }) => data);

export const fetchFeature = (
  departmentId: number | string,
  featureId: number,
  context: FeatureFieldsContext = 'update',
): Promise<AccountingFeature | undefined> =>
  axios
    .get(`${BASE}/features/all`, { params: { departmentId, context } })
    .then(({ data }) => (data as AccountingFeature[]).find((f) => f.id === featureId));

export interface InstallResponse {
  success: boolean;
  feature_id: number;
  redirectUrl?: string;
}

export const installFeature = (departmentId: number | string, featureId: number, data: Record<string, unknown> = {}): Promise<InstallResponse> =>
  axios
    .post(`${BASE}/features/${featureId}/install`, data, { params: { departmentId } })
    .then(({ data }) => data);

export const updateFeature = (departmentId: number | string, featureId: number, data: Record<string, unknown> = {}): Promise<void> =>
  axios
    .patch(`${BASE}/features/${featureId}`, data, { params: { departmentId } })
    .then(() => undefined);

export const uninstallFeature = (departmentId: number | string, featureId: number): Promise<void> =>
  axios
    .post(`${BASE}/features/${featureId}/uninstall`, {}, { params: { departmentId } })
    .then(() => undefined);

export interface BillingPackFeature {
  id: number;
  name: string;
  price: number;
  priceFormatted: string;
  priceType: string;
  group: string;
}

export interface BillingPack {
  id: number;
  name: string;
  price: number | null;
  priceFormatted: string | null;
  features: BillingPackFeature[];
}

export interface BillingFeature {
  id: number;
  name: string;
  price: number;
  priceFormatted: string;
  priceType: string;
  group: string;
}

export interface BillingPlansData {
  packs: BillingPack[];
  features: BillingFeature[];
  currentPricing: {
    onNewPricing: boolean;
    currentPackId: number | null;
    currentPackName: string | null;
  };
}

export const fetchBillingPlans = (departmentId: number | string): Promise<BillingPlansData> =>
  axios
    .get(`${process.env.REACT_APP_API_URL}/v3/billing/plans`, { params: { departmentId } })
    .then(({ data }) => data);

/** Tells the sales team (Slack #upsells) that an old-pricing account wants Recruitment. */
export const requestRecruitmentUpgrade = (departmentId: number | string): Promise<void> =>
  axios
    .post(`${process.env.REACT_APP_API_URL}/v3/billing/recruitment-request`, {}, { params: { departmentId } })
    .then(() => undefined);

/* ─── Lightspeed (email export) ─── */

export interface LightspeedMailAddress {
  scope: 'department' | 'section';
  section_id: number | null;
  section_name: string | null;
  address: string;
}

export interface LightspeedMailDepartmentAddresses {
  department_id: number;
  department_name: string;
  addresses: LightspeedMailAddress[];
}

/** Inbound email addresses (one principal per department + one per active section). */
export const getLightspeedMailAddresses = async (): Promise<{
  addresses_by_department: LightspeedMailDepartmentAddresses[];
  sync_email_enabled: boolean;
}> => {
  const { response } = await apiV3<{
    addresses_by_department: LightspeedMailDepartmentAddresses[];
    sync_email_enabled: boolean;
  }>('v3/integrations/lightspeed-mail/addresses');
  return response;
};

/** Latest reception timestamp for the current department, so we can tell whether the flow is live. */
export const getLightspeedMailLastReceived = async (): Promise<string | null> => {
  const { response } = await apiV3<{ installed: boolean; last_received_at: string | null }>(
    'v3/integrations/lightspeed-mail/logs',
  );
  return response.last_received_at ?? null;
};

/* ─── Clyo (closing report by email) ─── */

type V4PosMailAddresses = {
  data: {
    departmentId: number | string;
    departmentName: string | null;
    addresses: { scope: 'department' | 'section'; sectionId: number | null; sectionName: string | null; address: string }[];
  }[];
};

/**
 * Clyo's inbound addresses, the same shape as Lightspeed's. Clyo's mail import only exists on v4
 * (`integrations/clyo-mail/*`), which answers camelCase under `data`.
 */
export const getClyoMailAddresses = async (): Promise<LightspeedMailDepartmentAddresses[]> => {
  const { response } = await api<V4PosMailAddresses>('integrations/clyo-mail/addresses');
  return (response.data ?? []).map((department) => ({
    department_id: Number(department.departmentId),
    department_name: department.departmentName ?? '',
    addresses: department.addresses.map((address) => ({
      scope: address.scope,
      section_id: address.sectionId,
      section_name: address.sectionName,
      address: address.address,
    })),
  }));
};

/** When the last Clyo closing arrived for the current department. */
export const getClyoMailLastReceived = async (): Promise<string | null> => {
  const { response } = await api<{ data: { installed: boolean; lastReceivedAt: string | null } }>(
    'integrations/clyo-mail/logs',
  );
  return response.data?.lastReceivedAt ?? null;
};

/* ─── Outsource (partner agencies) ─── */

/** All partner agencies available to the current department, with their connection state. */
export const listOutsourceAgencies = (departmentId: number | string): Promise<OutsourceAgency[]> =>
  axios
    .get(`${BASE}/outsource/agencies`, { params: { departmentId } })
    .then(({ data }) => (data as { data: OutsourceAgency[] }).data);

/** Connect an agency (client number issued by the agency required); returns the refreshed list. */
export const connectOutsourceAgency = (
  departmentId: number | string,
  agencyId: number,
  clientNumber: string,
): Promise<OutsourceAgency[]> =>
  axios
    .post(
      `${BASE}/outsource/agencies/connect`,
      { agency_id: agencyId, client_number: clientNumber },
      { params: { departmentId } },
    )
    .then(({ data }) => (data as { success: boolean; agencies: OutsourceAgency[] }).agencies);

/** Disconnect an agency; returns the full refreshed agency list. */
export const disconnectOutsourceAgency = (
  departmentId: number | string,
  agencyId: number,
): Promise<OutsourceAgency[]> =>
  axios
    .post(`${BASE}/outsource/agencies/disconnect`, { agency_id: agencyId }, { params: { departmentId } })
    .then(({ data }) => (data as { success: boolean; agencies: OutsourceAgency[] }).agencies);
