interface IUserParamsReport {
  id?: string;
  name?: string;
}

interface IUserParamsSocialPartners {
  id?: string;
  name?: string;
}

export interface IUserParams {
  params?: {
    allow_edit_own_clockings: boolean;
    auto_approved_schedule_models: boolean;
    automatic_contracts: boolean;
    automatic_dimona?: boolean;
    auto_dimona_clocking?: boolean;
    auto_contract_clocking?: boolean;
    automatic_contract_template_id?: string | null;
    account_type?: string;
    manager_ressource_record_id?: string | null;
    user_type?: string;
    show_coworkers?: boolean;
    prior?: boolean;
    package?: boolean;
    dimona?: boolean;
    dimona_daily_registrations?: boolean;
    workerType?: string;
    shift_delay?: number;
    hides_delay?: number;
    price?: number;
    price_disabled?: boolean;
    hr_days_week?: number;
    hr_days_week_disabled?: boolean;
    hr_hours_week?: number;
    hr_max_hours_week?: number;
    hr_max_hours_week_disabled?: boolean;
    hr_dayoff_year?: number;
    hr_dayoff_year_disabled?: boolean;
    hr_max_hours_year?: number;
    hr_max_hours_trimester?: number;
    hr_partner?: string;
    hr_partners: {
      id: string;
      start?: number;
      end?: number;
      contractNumber: string;
    }[];
    reports_exclude?: string[];
    schedule_models?: { id: string; start: number; end?: number; generation: string; auto_approve: boolean }[];
    ay_sync?: boolean;
    /** On tient un compteur d'heures supplementaires pour cette personne. */
    count_extra_hours?: boolean;
    update_pro_sync?: boolean;
    payslips_access?: boolean;
    subcontractor_vat?: string | null;
    subcontractor_foreign?: boolean;
  };
  access?: {
    shifts?: boolean;
    dimona?: boolean;
    clockings?: boolean;
    requests?: boolean;
    documents?: boolean;
    reports?: boolean;
    timesheets: boolean;
    show_prices_info?: boolean;
    manage_productivity?: boolean;
    manage_recruitment?: boolean;
  };
  notifications?: {
    email_active?: boolean;
    sms_active?: boolean;
    push_active?: boolean;
    confirm?: boolean;
  };
  integrations?: {
    [key: string]: string;
  };
  integrationValues?: {
    [key: string]: [
      {
        label: string;
        value: string;
      },
    ];
  };
  skills?: string[];
  sections?: string[];
  reports?: string[];
  reportsList?: IUserParamsReport[];
  socialPartners?: IUserParamsSocialPartners[];
  /** Outsource interim agencies that "manage" this worker (= agencies who can bill them). */
  managedAgencies?: string[];
  /** Catalog of agencies installed on the active account, returned alongside managedAgencies. */
  availableAgencies?: {
    id: string;
    slug: string;
    label: string;
    logo: string | null;
  }[];
}
