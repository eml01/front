export interface IAccountingCustomer {
  account_id: string;
  department_id: string | null;
  linked_department: {
    id: string;
    company: string;
    address: string;
    zip: string;
    city: string;
    country: string;
    vat: string;
  } | null;
  country: string;
  company: string;
  email: string;
  chartmogul_id: string | null;
  created_at: string;
  id: string;
  stripe_customer_id: string | null;
  hubspot_customer_id: string | null;
  updated_at: string;
  total_invoiced: number;
  total_paid: number;
  total_unpaid: number;
  subscription_id: string | null;
  subscription_period: string | null;
  next_run_date: string | null;
  last_run_date: string | null;
  last_invoice_date: string | null;
  vat: string;
  vat_validated: boolean;
  should_apply_tax: boolean;
  europe: boolean;
  payment_methods: IAccountingCustomerPaymentMethod[];
}

export interface IAccountingAccount {
  id: string;
  department_id: string | null;
  linked_department: {
    id: string;
    company: string;
    address: string;
    zip: string;
    city: string;
    country: string;
    vat: string;
  } | null;
  country: string;
  company: string;
  email: string;
  created_at: string;
  updated_at: string;
  vat: string;
  vat_validated: boolean;
  should_apply_tax: boolean;
  europe: boolean;
}

export interface IAccountingExternalInvoice {
  id: string;
  created_by: string;
  email: string;
  company: string;
  vat: string;
  apply_21: boolean;
  last_name: string;
  first_name: string;
  address: string;
  country: string;
  zip: string;
  city: string;
  language: string;
  invoice_id: string;
  date: string;
  due_date: string;
  payment_reference: string;
  sub_total: string;
  tax: string;
  total: string;
  pdf: string;
  invoice_type: string;
  peppol?: boolean;
  created_at: string;
  updated_at: string;
}

export interface IAccountingCustomerFilters {
  search: string;
  countries: string[];
  vat: 'all' | 'validated' | 'not_validated';
  subscription: 'all' | 'with' | 'without' | 'month' | 'year';
  paid: 'all' | 'paid' | 'unpaid';
}

export interface IAccountingInvoiceFilters {
  search: string;
  statuses: string[];
  types: string[];
  countries: string[];
  peppolFailed?: boolean;
}

export interface IAccountingCreditNoteFilters {
  search: string;
  statuses: string[];
}

export interface IAccountingSubscriptionFilters {
  search: string;
  statuses: string[];
  types: string[];
}

export interface IAccountingCustomerDetails {
  account: {
    account_type: string;
    address: string;
    city: string;
    company: string;
    country: string;
    email: string;
    first_name: string;
    id: string;
    department_id: string | null;
    invoice_email: string | null;
    invoice_first_name: string | null;
    invoice_last_name: string | null;
    invoice_phone: string | null;
    last_name: string;
    phone: string;
    vat: string;
    vat_validated: boolean;
    zip: string;
    should_apply_tax: boolean;
    europe: boolean;
  };

  customer: {
    chartmogul_id: string | null;
    created_at: string;
    id: string;
    peppol_id: string | null;
    stripe_customer_id: string | null;
    hubspot_customer_id: string | null;
    updated_at: string;
  };

  payment_methods: IAccountingCustomerPaymentMethod[];

  subscription: {
    id: string;
    billing_period_unit: 'month' | 'year';
  } | null;
}

export interface IAccountingCustomerPaymentMethod {
  bank_code: string | null;
  bank_country: string | null;
  bank_last4: number;
  branch_code: string | null;
  card_brand: string | null;
  card_country: string | null;
  card_exp_month: number | null;
  card_exp_year: number | null;
  card_funding: string | null;
  card_last4: string | null;
  created_at: string;
  default: boolean;
  id: string;
  base_id: string;
  method_type: string;
  mandate_url: string | null;
  mandate_status: 'active' | 'inactive' | 'pending' | null;
  updated_at: string | null;
}

export interface IAccountingInvoice {
  customer_id: string | null;
  apply_21?: boolean;
  na?: boolean;
  comment: string | null;
  created_at: string;
  created_by: string | null;
  date: string;
  due_date: string;
  id: string;
  payment_type: string | null;
  invoice_id: string;
  language: string;
  invoice_note: string | null;
  invoice_pdf: string;
  pdf?: string;
  invoice_type: 'recurring' | 'upsell' | 'service/onboarding' | 'onetime' | 'yearly' | 'other' | 'external';
  linked_creditnote_id: string | null;
  linked_payments: string | null;
  payment_date: string;
  payment_reference: string | null;
  period: string;
  reminder_sent_at: string | null;
  next_reminder_sent_at: string | null;
  last_reminder_sent_at: string | null;
  formal_notice_sent_at: string | null;
  sent_at: string | null;
  status: 'paid' | 'payment_due' | 'unpaid' | 'void' | 'dispute' | 'unapproved' | 'approved' | 'processing';
  subscription_id: string | null;
  sub_total: number;
  tax: number;
  total: number;
  updated_at: string | null;
  company?: string | null;
  linked_department: {
    id: string;
    company: string;
    address: string;
    zip: string;
    city: string;
    country: string;
    vat: string;
  } | null;
  customer?: string | null;
  email?: string | null;
  phone?: string | null;
  vat?: string | null;
  address?: string | null;
  zip?: string | null;
  city?: string | null;
  country: string;
  first_name?: string | null;
  last_name?: string | null;
  should_apply_tax: boolean;
  europe: boolean;
  items: IAccountingInvoiceItem[];
  payments: IAccountingPayment[];
  events: IAccountingInvoiceEvent[];
  peppolLogs?: IPeppolLog[];
  peppol?: boolean;
  total_payment_amount: number | null;
  account_id?: string | null;
  payment_methods: {
    id: string;
    card_brand: string;
    method_type: string;
    default: boolean;
  }[];
  previous_invoice: string | null;
  next_invoice: string | null;
}

export interface IAccountingPayment {
  id: string;
  type: 'invoice' | 'credit_note';
  status: 'in_progress' | 'success' | 'voided' | 'failure' | 'timeout' | 'needs_attention';
  payment_method: 'card' | 'sepa_debit' | 'bank' | 'credit_note';
  date: string;
  amount: number;
  created_at: string;
  updated_at: string;
}

export interface IAccountingInvoiceEvent {
  id: string;
  stripe_event_id: string;
  stripe_event_name: string;
  created_at: string;
  updated_at: string;
}

export interface IPeppolLog {
  id: string;
  status: string;
  error_message: string | null;
  log_path: string | null;
  xml_path: string | null;
  receipt_path: string | null;
  created_at: string;
}

export interface IAccountingCustomerEvent {
  created_at: string;
  id: string;
  object_id: string;
  type: string;
  stripe_event_id: string;
}

export interface IAccountingCustomerEmail {
  id: string;
  sent_by: string;
  to: string;
  data: {
    action: string;
  };
  created_at: string;
}

export interface IAccountingCustomerLog {
  id: string;
  created_by: string;
  description: string;
  created_at: string;
}

export interface IAccountingCreditNote {
  id: string;
  customer_id: string;
  company: string | null;
  address: string;
  city: string;
  country: string;
  zip: string;
  last_name: string;
  first_name: string;
  email: string;
  vat: string;
  language: string;
  credit_note_id: string;
  status: 'adjusted' | 'refunded' | 'refund_due' | 'voided';
  invoice_id: string | null;
  reference_invoice_id: string;
  type: string;
  date: string;
  sub_total: number;
  tax: number;
  total: number;
  amount_allocated: number;
  amount_refunded: number;
  amount_available: number;
  credit_note_pdf: string;
  payment_type: string | null;
  reason_code: string | null;
  customer_comment: string | null;
  internal_comment: string | null;
  should_apply_tax: boolean;
  europe: boolean;
  peppol?: boolean;
  created_at: string;
  updated_at: string | null;
  items: IAccountingCreditNoteItem[];
  payments?: any[];
  peppolLogs?: IPeppolLog[];
}

export interface IAccountingSubscription {
  id: string;
  company: string | null;
  address: string;
  city: string;
  country: string;
  zip: string;
  email: string;
  vat: string;
  first_name?: string;
  last_name?: string;
  account_id: string;
  customer_id: string;
  billing_period_unit: 'month' | 'year';
  billing_no_usage: boolean;
  status: 'active' | 'cancelled' | 'paused' | 'pending';
  activated_at: string;
  recurring_invoice_date: string;
  last_run_date: string | null;
  last_invoice_date: string | null;
  next_run_date: string | null;
  pause_billing_until: string | null;
  stop_billing_at: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface IAccountingSubscriptionPricingPlan {
  id: string;
  price: number;
  desc: string;
}

export interface IAccountingInvoiceItem {
  id?: string;
  sub_total: number;
  tax?: number;
  total?: number;
  quantity?: number;
  description?: string;
  created_at?: string;
  updated_at?: string | null;
}

export interface IAccountingCreditNoteItem {
  id?: string;
  sub_total: number;
  tax?: number;
  total?: number;
  quantity?: number;
  description?: string;
  created_at?: string;
  updated_at?: string | null;
}

export interface IAccountingQuote {
  id: string;
  created_by: string;
  customer: {} | null;
  quote_id: string;
  invoice_id: string | null;
  status: 'unpaid' | 'paid';
  yearly: boolean;
  email: string;
  company: string;
  vat: string;
  apply_21: boolean;
  na: boolean;
  last_name: string;
  first_name: string;
  address: string;
  country: string;
  zip: string;
  city: string;
  language: string;
  date: string;
  due_date: string;
  payment_reference: string;
  sub_total: number;
  tax: number;
  total: number;
  pdf: string;
  files: string[];
  created_at: string;
  items: IAccountingQuoteItem[];
  hash: string;
  views: number;
}

export interface IAccountingQuoteFilters {
  search: string;
}

export interface IAccountingQuoteItem {
  id?: string;
  sub_total: number;
  tax?: number;
  total?: number;
  quantity?: number;
  description?: string;
  created_at?: string;
  updated_at?: string | null;
}

export interface IAccountingQuoteItemOption {
  id: string;
  description: string;
  price: number;
}

export interface IAccountingPartnerInvoiceFilters {
  search: string;
  statuses: string[];
  types: string[];
  countries: string[];
}

export interface ISalesPartner {
  id: number;
  name: string;
}
