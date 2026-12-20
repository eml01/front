export type IntegrationGroup = 'productivity' | 'pay' | 'data-sync' | 'training';

export type IntegrationPriceType = 'month' | 'year' | 'free' | 'onetime';

/** null = one-click install */
export type InstallationType = 'oauth' | 'credentials' | null;

export interface FeatureField {
  name: string;
  label: string;
  description: string | null;
  placeholder: string | null;
  type: 'text' | 'password' | 'select' | 'checkbox' | 'int' | 'float' | 'date';
  required: boolean;
  multiple: boolean;
  options: { key: string; label: string }[] | null;
  step?: 1 | 2;
  current_value?: unknown;
}

export interface PackRef {
  id: number;
  name: string;
  title: string;
  price: number | null;
}

export interface FeatureDependency {
  id: number;
  name: string;
  title: string;
  logo: string | null;
  required: boolean;
  installed: boolean;
  locked_by_pack: boolean;
  available_in_packs: PackRef[];
}

export interface PackAvailability {
  locked_by_pack: boolean;
  included_in_pack: boolean;
  available_in_packs: PackRef[];
}

export interface AccountingFeature {
  id: number;
  name: string;
  group: string;
  category: string;
  price: number;
  price_type: IntegrationPriceType;
  installation_type: InstallationType;
  countries: string[];
  company: string | null;
  logo: string | null;
  preferred_partner: boolean;
  title: string;
  description: string;
  full_description: string | null;
  images: string[];
  /** Embeddable player URL (YouTube embed, Cloudflare Stream iframe, ...). */
  video?: string | null;
  legal_url: string | null;
  privacy_url: string | null;
  fields: FeatureField[] | null;
  /** Installed, the app still waits for the customer's own setup (Dimona's ONSS connection). */
  setup_pending?: boolean;
  /** Sold on new pricing only: a legacy-pricing account sees it locked (./pack-lock). */
  new_pricing_only?: boolean;
  dependencies?: FeatureDependency[];
  pack_availability?: PackAvailability | null;
}

export interface InstalledFeature {
  id: number;
  customer_id: number;
  feature_id: number;
  quantity: number;
  custom_price: number | null;
  data: Record<string, any> | null;
}

/** A partner staffing agency selectable through the Outsource integration. */
export interface OutsourceAgency {
  id: number;
  name: string;
  logo: string | null;
  connected: boolean;
}
