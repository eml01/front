export type HubSpotBrickType = 'contact' | 'company' | 'sector' | 'company_link';

export interface HubSpotBrick {
  type: HubSpotBrickType;
  label: string;
  alert: boolean;
  runs: number;
  expected_runs: number;
  last_run_at: string | null;
  summary: string;
  problems: string[];
  details: string[];
  failed: number;
  failed_run_ids: number[];
}

export type HubSpotUnlinkedStatus = 'unlinked' | 'dead' | 'excluded' | 'linked';

export interface HubSpotUnlinkedAccount {
  account_id: number;
  company: string | null;
  account_type: string | null;
  vat: string | null;
  country: string | null;
  created_at: string | null;
  department_id: number | null;
  hubspot_contact_id: string | null;
  hubspot_deal_id: string | null;
  sales_name: string | null;
  status: HubSpotUnlinkedStatus;
  company_id: string | null;
  dead_at: string | null;
  missing_company: boolean;
  missing_contact: boolean;
  missing_deal: boolean;
}

export interface HubSpotAmbiguity {
  account_id: number;
  company: string | null;
  account_type: string | null;
  department_id?: number | null;
  on: 'vat' | 'name' | 'similar';
  candidates: string[];
  names?: string[];
}

export interface HubSpotFailureAccount {
  account_id: number;
  company: string | null;
  department_id: number | null;
}

export interface HubSpotFailure {
  id: number;
  run_id: number;
  object_type: string;
  object_id: string;
  status: number | null;
  message: string | null;
  accounts: HubSpotFailureAccount[];
  created_at: string | null;
}

export type HubSpotQualitySeverity = 'error' | 'warning' | 'info';

export type HubSpotQualityExample = Record<string, string | number | null>;

export interface HubSpotQualityCheck {
  key: string;
  severity: HubSpotQualitySeverity;
  count: number;
  examples: HubSpotQualityExample[];
}

export interface HubSpotHealthResponse {
  generatedAt: string;
  bricks: HubSpotBrick[];
  unlinked: HubSpotUnlinkedAccount[];
  ambiguities: HubSpotAmbiguity[];
  failures: HubSpotFailure[];
  unmapped: Record<string, Record<string, number>>;
  quality: HubSpotQualityCheck[];
}

export interface HubSpotAccountLinksPayload {
  company_id?: string;
  contact_id?: string;
  deal_id?: string;
}

export interface HubSpotAccountLinkResult {
  ok: boolean;
  id: string | null;
  message: string;
}

export interface HubSpotAccountLinksResponse {
  results: Partial<Record<'company' | 'contact' | 'deal', HubSpotAccountLinkResult>>;
  account: {
    account_id: number;
    hubspot_uuid: string | null;
    hubspot_contact_id: string | null;
    hubspot_deal_id: string | null;
  };
}
