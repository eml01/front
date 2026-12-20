import { TQuotaUnit } from './insights/quota-unit.model';
type Unit = 'day' | 'hour';
export enum ColoredShiftsTypes {
  SKILLS = 'skills',
  STATUS = 'status',
  ATTRIBUTES = 'attributes',
}
export enum ScheduleViewsTypes {
  DAY = 'day',
  OPS = 'ops',
  WEEK = 'week',
  SERVICES = 'services',
  MONTH = 'month',
}
export interface IAiPlanningSettings {
  use_sections: boolean;
  use_skills: boolean;
  strict_skills: boolean;
  use_revenue: boolean;
  use_weather: boolean;
  use_compatibility: boolean;
  use_equity: boolean;
  optimize_costs: boolean;
  use_quotas: boolean;
  use_turnover: boolean;
  use_feedback: boolean;
  use_legal_constraints: boolean;
  respect_weekly_hours: boolean;
  check_availability: boolean;
  use_contractual_fallback: boolean;
  fallback_open_shifts: boolean;
  historical_months: number;
  default_prompt: string | null;
}

export interface IDepartmentSettings {
  department?: {
    company?: string;
    shortcode?: string;
    country?: string;
    api_key?: string;
    image?: string;
    qrcode?: string;
    fulladdress?: string;
    currency?: string;
    public_url?: string;
    calendar_link?: string;
    constraintsId: string;
    tablet_picture?: boolean;
    random_picture?: boolean;
    clockin?: boolean;
    clockin_enable?: boolean;
    tablet_logo_url?: string | null;
  };
  schedule?: {
    start_hour: number;
    end_hour: number;
    order_by_week: string;
    order_by_day: string;
    validate_shifts: boolean;
    custom_rules_enabled?: boolean;
    shyfts_market: boolean;
    backgrounds: { start: number; end: number; color: string }[];
    dynamic_hour?: boolean;
    shift_grouping?: boolean;
    force_section?: boolean;
    ghost_shifts?: boolean;
    global_stats?: boolean;
    filter_stats?: boolean;
    showall_ressources?: boolean;
    show_shift_price?: boolean;
    shift_tags_enabled?: boolean;
    count_free_shift_in_head_count?: boolean;
    show_comments?: boolean;
    sidebarCounters?: boolean;
    split_daynight?: boolean;
    notif_approve_schedule?: boolean;
    enable_provisional?: boolean;
    monthly_group_by_sections?: boolean;
    weekly_group_by_sections_enabled?: boolean;
    swap_shift?: {
      active?: boolean;
      auto_approve?: boolean;
      message_each_request?: boolean;
      message_on_transfert?: boolean;
    };
    colored_shifts?: ColoredShiftsTypes;
    schedule_views?: ScheduleViewsTypes;
    default_schedule_view: string;
    auto_approved_schedule_models: boolean;
    disable_service_view_duplicates: boolean;
    old_schedule_models: boolean;
    enable_change_requests?: boolean;
    change_requests_delay?: number;
    leave_request_days: string;
    allow_vacation_requests_comment?: boolean;
    paid_break_enabled?: boolean;
    cost_calculation_price_source?: 'contract' | 'profile';
  };
  general?: {
    allow_contract_signature?: boolean;
    extrahours_enabled?: boolean;
    /** Periode du compteur d'heures supp : une ligne par semaine ISO ou par mois civil. */
    extrahours_calculation?: 'week' | 'month';
    extrahours_endtime?: string;
    extrahours_starttime?: string;
    hs_diff_plan_clock?: boolean;
    leave_reset_month?: number;
    default_fulldayhours?: number;
    hr_timesheet_view_mode?: number;
    enable_section?: boolean;
    enable_availability?: boolean;
    nightshift_start?: string;
    nightshift_end?: string;
    nightshift_code_id?: string;
    homeworking?: boolean;
    automatic_dimona?: boolean;
    automatic_contracts?: boolean;
    contract_direct_dimona?: boolean;
    /** The employer's opt-in, stored on its ONSS connection: null when no active connection files for the department. */
    extra_day_flat_rate?: boolean | null;
    group_document_signatures?: boolean;
    auto_approve_documents?: boolean;
    sms_active?: boolean;
    hide_past_shifts?: boolean;
    hide_past_shifts_treshold?: number;
    show_extra_hours?: boolean;
    intervention_sheets?: boolean;
    vacation_requests?: boolean;
    block_leave_requests_on_empty_balance?: boolean;
    show_only_startdate?: boolean;
    counters_values?: 'HOURS' | 'DAYS';
    treshold_halfday?: number;
    enable_turnover?: boolean;
    import_turnover_vat_excluded?: boolean;
    import_turnover_start_time?: string;
    import_turnover_end_time?: string;
    productivity_by_section_enabled?: boolean;
    section_required_on_user_create?: boolean;
    insight_type: 'ca' | 'table_reservations' | 'number_of_events';
    staff_quota_calculation_method: 'manual' | 'insights_based' | 'disabled';
    clockin_dashboard?: boolean;
    activateAvailabilityAll?: boolean;
    availability_delay?: number;
    dimona_shyft_clocking_correction?: boolean;
    dimona_free_clocking_registration?: boolean;
    enable_clocking_costs?: boolean;
    ai_planning_generation_enabled?: boolean;
    ai_planning_generation_default_prompt?: string | null;
    ai_planning_strict_skills?: boolean;
    niss_flagging_enabled?: boolean;
    ranking_enabled?: boolean;
    shyfter_talk?: boolean;
  };
  ai?: {
    enabled?: boolean;
    default_prompt?: string | null;
    strict_skills?: boolean;
    historical_months?: number;
    settings?: IAiPlanningSettings | null;
  };
  dpae_settings?: {
    urssaf_enabled?: boolean;
    dpae_automatic?: boolean;
    siret?: string;
    ape_code?: string;
    urssaf_code?: string;
    health_service_code?: string;
  };
  hr?: {
    holiday_special_code_enabled?: boolean;
    holiday_special_code?: string;
    custom_hr_codes?: {
      code?: string;
      description?: string;
    }[];
    hr_pause_deduction?: 'start' | 'end';
  };
  account?: {
    clockin_account?: boolean;
    receive_invoices_email?: boolean;
    invoice_email?: string;
    accountType?: string;
    demoData?: boolean;
    totalUsers?: number;
    totalPrice?: number;
    pricePerUser?: number;
    dimona_daily_registrations?: boolean;
    hasPaymentMethods?: boolean;
    paymentMethods?: {
      account_id: number;
      bank_code: string | null;
      bank_country: string | null;
      bank_last4: string | null;
      branch_code: string | null;
      card_brand: string | null;
      card_country: string | null;
      card_exp_month: number | null;
      card_exp_year: number | null;
      card_funding: string | null;
      card_last4: number | null;
      created_at: string;
      default: number;
      deleted_at: string | null;
      id: number;
      method_type: 'card' | 'sepa_debit';
      payment_method_id: string;
      stripe_customer_id: string;
      updated_at: string;
    }[];
  };
  datas?: {
    languages?: {
      id: number;
      name: string;
    }[];
    hr_partners?: {
      id: number;
      name: string;
    }[];
    constraints?: {
      id: number;
      name: string;
    }[];
  };
  pauses?: {
    paid: boolean;
    from: number;
    duration: number;
    onlyClocking: boolean;
  }[];
  allowances?: {
    id?: string;
    name: string;
    from: number;
    to: number;
    minwork: number;
    value?: number;
  }[];
  alerts?: {
    value: number;
    unit: Unit;
  }[];
  user?: {
    fistname?: string;
    lastname?: string;
    recordId?: string;
    picture?: string;
    lang?: number;
  };
  clockin?: {
    offline_clockings?: boolean;
    paid_clockin_break?: boolean;
    enable_mobile_clockin?: boolean;
    enable_qrcode?: boolean;
    show_tools?: boolean;
    enable_comment?: boolean;
    comment_mandatory?: boolean;
    geolocation?: boolean;
    freeclockin?: boolean;
    approve_freeclockin?: boolean;
    clockin_warning_manager?: boolean;
    clockout_warning_manager?: boolean;
    clockout_warning?: boolean;
    clockout_warning_late?: boolean;
    clocking_forgot?: boolean;
    clocking_range_flagging_enabled?: boolean;
    clocking_range_flagging_limit?: number;
    clocking_round_start?: boolean;
    clocking_round_end?: boolean;
    clockin_round_planned_start_enabled?: boolean;
    clockin_round_planned_end_enabled?: boolean;
    clocking_before?: boolean;
    clocking_after?: boolean;
    hide_past_clockings?: boolean;
    pause_round_start?: boolean;
    pause_round_end?: boolean;
    qrcode_mandatory?: boolean;
    apply_planned_break_when_not_clocked?: boolean;
    breaks?: {
      direction?: string;
      interval?: number;
      takeShiftMinimum?: boolean;
    };
    rounding?: {
      start: {
        strategy?: string;
        until_minutes?: number;
        until_direction?: string;
        near_interval?: number;
        near_direction?: string;
        max_limit?: number;
      };
      end: {
        strategy?: string;
        until_minutes?: number;
        until_direction?: string;
        near_interval?: number;
        near_direction?: string;
        max_limit?: number;
      };
    };
  };
  subscribe?: {
    subscribe_active?: boolean | null;
    subscribe_title?: string | null;
    subscribe_content?: string | null;
    extraFields?: string[] | null;
  };
  'resources-subscribe'?: {
    [key: string]: {
      subscribe_active?: boolean | null;
      subscribe_title?: string | null;
      subscribe_content?: string | null;
      extraFields?: string[] | null;
    };
  };
  clocking?: {
    restomax_clockings?: boolean;
  };
  insights?: {
    coefficient?: number;
    productivity_clocking?: boolean;
    provisional_auto_generate?: boolean;
    unit?: TQuotaUnit;
    productivity_calculation_type?: 'HOURS_WORKED' | 'STAFF_COSTS';
    cost_calculation_base?: 'gross' | 'employer';
  };
  pos?: {
    logo: string | null;
    primary: string;
    secondary: string;
    background: string;
    disabled: string;
    error: string;
    clocking_details?: boolean;
    worked_hours?: boolean;
    comment?: boolean;
    comment_mandatory?: boolean;
    allow_contract_signature?: boolean;
  };
}
