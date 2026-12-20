import apiV3 from '@/api/v3';

export type CapabilityType = 'flag' | 'feature' | 'marketplace';

export interface CapabilityItem {
  type: CapabilityType;
  key: string;
  label: string;
  enabled: boolean;
  group?: string;
  slug?: string;
  source?: 'pack' | 'manual';
  company?: string;
}

export interface CapabilitySection {
  key: string;
  label: string;
  items: CapabilityItem[];
}

export interface GetAccountCapabilitiesResponse {
  account: {
    id: string;
    company: string;
    department_id: string | null;
    has_customer: boolean;
    new_pricing: boolean;
  };
  sections: CapabilitySection[];
}

export interface AccountOption {
  id: string;
  company: string;
  email: string;
}

export const getAccounts = async () => {
  const { response } = await apiV3<{ accounts: AccountOption[] }>('v3/super-admin/accounting/accounts');
  return response.accounts;
};

export const getAccountCapabilities = async (accountId: string) => {
  const { response } = await apiV3<GetAccountCapabilitiesResponse>(
    `v3/super-admin/accounting/accounts/${accountId}/capabilities`,
  );
  return response;
};

export const updateAccountCapability = async (
  accountId: string,
  payload: { type: CapabilityType; key: string; enabled: boolean },
) => {
  await apiV3(`v3/super-admin/accounting/accounts/${accountId}/capabilities`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
};
