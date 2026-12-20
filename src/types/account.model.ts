export interface IAccount {
  email: string;
  active: boolean;
  accountActive: boolean;
  accountId: string;
  accountName: string;
  accountType: string;
  attributes: number;
  country: string;
  departmentActive: boolean;
  departmentId: string;
  departmentName: string;
  lang: string;
  shifts: number;
  shortcode: string;
  subscribedate: number;
  trial: boolean;
  users: number;
  salesid?: string;
  cbSubscriptionId?: boolean;
  cbCustomerId?: string;
  lastActivity?: string | null;
  customerSuccessId?: string | null;
  partnerId?: string | null;
  salesPartnerId?: string | null;
  clockings?: number;
  stats?: {
    current_users: number | null;
    diff_week_clockings: number | null;
    diff_week_shifts: number | null;
    last_shift: number;
    next_approved_shifts: number | null;
    next_unapproved_shifts: number | null;
    next_week_approved_shifts: number | null;
    next_week_unapproved_shifts: number | null;
    previous_15days_approved_shifts: number | null;
    previous_15days_clockings: number | null;
    previous_30_15_approved_shifts: number | null;
    previous_30_15_clockings: number | null;
    previous_month_approved_shifts: number | null;
    previous_week_approved_shifts: number | null;
    previous_week_clockings: number | null;
    total_users: number | null;
  };
  newPrices: boolean;
}

const ACCOUNT_TYPES = [
  {
    value: 'ONBOARDING',
    text: 'Onboarding',
  },
  {
    value: 'FREE TRIAL',
    text: 'Free trial',
  },
  {
    value: 'ONBOARDING FINISHED',
    text: 'Onboarding finished',
  },
  {
    value: 'PAID',
    text: 'Paid',
  },
  {
    value: 'CHURN',
    text: 'Churn',
  },
  {
    value: 'INACTIVE',
    text: 'Inactive',
  },
  {
    value: 'BLOCKED',
    text: 'Blocked',
  },
  {
    value: 'FREE',
    text: 'Free',
  },
  {
    value: 'DEMO',
    text: 'Demo',
  },
];

const ACCOUNT_TYPES_ONBOARDING = [
  {
    value: 'ONBOARDING',
    text: 'Onboarding',
  },
  {
    value: 'ONBOARDING FINISHED',
    text: 'Onboarding finished',
  },
];

const ACCOUNT_TYPES_OTHERS = [
  {
    value: 'PAID',
    text: 'Paid',
  },
  {
    value: 'BLOCKED',
    text: 'Blocked',
  },
  {
    value: 'CHURN',
    text: 'Churn',
  },
  {
    value: 'INACTIVE',
    text: 'Inactive',
  },
  {
    value: 'FREE',
    text: 'Free',
  },
  {
    value: 'RGPD',
    text: 'RGPD',
  },
  {
    value: 'TRIAL',
    text: 'TRIAL',
  },
  {
    value: 'TRIAL_CONFIRMED',
    text: 'TRIAL_CONFIRMED',
  },
  {
    value: 'TRIAL_CANCELLED',
    text: 'TRIAL_CANCELLED',
  },
  {
    value: 'SEASONAL',
    text: 'Seasonal',
  },
  {
    value: 'DEMO',
    text: 'Demo',
  },
];

const ACCOUNT_TYPES_FINANCES = [
  {
    value: 'BANKRUPT',
    text: 'Bankrupt (faillite)',
  },
  {
    value: 'BAILIFF',
    text: 'Bailiff (huissier de justice)',
  },
];

const PAYMENT_TYPES = [
  {
    value: 'CREDITCARD_SEPA',
    text: 'VISA-SEPA',
  },
  {
    value: 'WIRE_TRANSFER',
    text: 'Virement',
  },
  {
    value: 'ONETIME',
    text: 'One time',
  },
];

const LANGUAGES = [
  {
    value: 'Français',
    text: 'Français',
  },
  {
    value: 'Nederlands',
    text: 'Nederlands',
  },
  {
    value: 'English',
    text: 'English',
  },
];

export {
  ACCOUNT_TYPES,
  ACCOUNT_TYPES_FINANCES,
  ACCOUNT_TYPES_ONBOARDING,
  ACCOUNT_TYPES_OTHERS,
  LANGUAGES,
  PAYMENT_TYPES,
};
