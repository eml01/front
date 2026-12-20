import { ColoredShiftsTypes, ScheduleViewsTypes } from './department-settings.model';

type Role = 'ADMIN' | 'PLANNING' | 'HR' | 'USER';

/**
 * Le niveau de paie : rien, preparer, ou preparer et transmettre.
 *
 * Un etablissement se prepare rarement par la personne qui le cloture : les RH,
 * le planning et une partie des admins verifient le mois, une personne verrouille
 * les semaines et envoie le fichier. Voir PayrollLevel cote V4.
 */
export type PayrollLevel = 'none' | 'preparer' | 'approver';
export interface IDepartment {
  id?: string;
  ai?: {
    ai_planning_generation_enabled: boolean;
    ai_planning_generation_default_prompt: string | null;
    ai_planning_strict_skills: boolean;
  };
  partnerId?: number;
  access?: {
    clockings?: boolean;
    dimona?: boolean;
    documents?: boolean;
    reports?: boolean;
    requests?: boolean;
    shifts?: boolean;
    timesheets?: boolean;
    prices?: boolean;
  };
  support?: boolean;
  accountId?: string;
  accountType?: string;
  accountEmail?: string;
  accountCompany?: string;
  accountAddress?: string;
  accountCity?: string;
  accountZip?: string;
  accountCountry?: string;
  accountVat?: string;
  landphone?: string;
  company?: string;
  shortcode?: string;
  fullAddress?: string;
  dateCreated?: number;
  phone?: string | null;
  timezone?: string | null;
  ay_core?: boolean | number;
  up_core?: boolean | number;
  apiKey?: string;
  clockin?: boolean;
  currency?: string;
  paymentRisk?: boolean;
  dpae_enabled?: boolean;
  clockinParams?: {
    clockingValidation?: boolean;
    approveFreeclockin?: boolean;
    clockinWarningManager: boolean;
    clockinWarningManagerTresh: number;
    clockinWarningManagerTreshType: number;
    clockoutWarningManager: boolean;
    clockoutWarningManagerTresh: number;
    clockoutWarningLate: boolean;
    clockoutWarningLateTresh: number;
    clockinWarningUser: boolean;
    clockinWarningUserTresh: number;
    clockinMandatory: boolean;
    clockinPosition: boolean;
    clockoutPosition: boolean;
    clockoutWarning: boolean;
    clockoutWarningTresh: number;
    clockoutWarningRange: number;
    clockoutWarningRangeMeters: number;
    freeclockin: boolean;
    enableMobileClockin: boolean;
    enableQrCode: boolean;
    clocking_range_flagging_enabled: boolean;
    clocking_range_flagging_limit: number;
    paidClockinBreak?: boolean;
  };
  enablePackages?: boolean;
  scheduleParams?: {
    splitDayNight: boolean;
    showallRessources?: boolean;
    productivity_calculation_type?: 'HOURS_WORKED' | 'STAFF_COSTS';
    coefficient?: number;
    default_hours?: number;
    startHour?: number;
    endHour?: number;
    dynamicHour?: boolean;
    pauseAuto?: boolean;
    pauses?: {
      from: number;
      duration: number;
      paid: boolean;
    }[];
    count_free_shift_in_head_count?: boolean;
    showSkillsInschedule?: boolean;
    enableProvisional?: boolean;
    showComment?: boolean;
    orderByWeek?: string;
    orderByDay?: string;
    validateShifts?: boolean;
    shyftsMarket?: boolean;
    sidebarCounters?: boolean;
    force_section?: boolean;
    ghost_shifts?: boolean;
    global_stats?: boolean;
    filter_stats?: boolean;
    default_shift_start_time?: number;
    default_shift_end_time?: number;
    filter_operator?: string;
    monthly_group_by_sections?: boolean;
    weekly_group_by_sections_enabled?: boolean;
    productivity_clocking?: boolean;
    productivity_by_section_enabled?: boolean;
    staff_quota_calculation_method?: 'manual' | 'insights_based' | 'disabled';
    swap_shift_enabled?: boolean;
    /** Productivity unit (Paramètres généraux > Productivité calculée sur) */
    insight_type?: 'ca' | 'table_reservations' | 'number_of_events';
    /** Unit driving the staffing need (Paramètres généraux > Besoin en personnel calculé sur) */
    staffing_insight_type?: 'ca' | 'table_reservations' | 'number_of_events';
    colored_shifts?: ColoredShiftsTypes | null;
    schedule_views?: ScheduleViewsTypes | null;
    default_schedule_view?: 'day' | 'week' | 'services' | 'ops' | 'month';
    custom_quota_templates?: boolean;
    showShiftPrice?: boolean;
    enable_change_requests?: boolean;
    shift_tags_enabled?: boolean;
    custom_rules_enabled?: boolean;
    disable_service_view_duplicates?: boolean;
    allow_vacation_requests_comment?: boolean;
    paidBreakEnabled?: boolean;
  };
  params?: {
    enableSkills: boolean;
    enableAttributes: boolean;
    enableAvailability: boolean;
    enableTurnover: boolean;
    dimona: boolean;
    extrahoursEnabled?: boolean;
    automaticDimona?: boolean;
    automaticContracts?: boolean;
    clockingDashboard?: boolean;
    dimona_daily_registrations?: boolean;
    dimona_free_clocking_registration_department?: boolean;
    dimona_shyft_clocking_correction?: boolean;
    dimonaShyftClockingCorrection: boolean;
    payReport?: boolean;
    fullHrTab?: boolean;
    testAlone?: boolean;
    hr_historisation?: boolean;
    package?: boolean;
    clockin?: boolean;
    worktimeCalculationMethod?: 'HOURS' | 'DAYS';
    enable_clocking_costs?: boolean;
    enable_balance_avenant?: boolean;
    dimona_free_clocking_registration: boolean;
    showExtraHours?: number;
    dimonaKey: '3' | '4';
    showShiftPrice: boolean;
    niss_flagging_enabled: boolean;
    /** Le compte applique ses verrous de paie : sinon l'ecran de verrouillage n'a rien a offrir. */
    payrollLockEnforced?: boolean;
    /**
     * Jusqu'ou va cette personne dans la paie de cet etablissement.
     *
     * Absent, c'est 'approver' : le defaut du back pour tout manager, et l'onglet
     * Paie tel qu'il etait avant que le reglage existe.
     */
    payrollLevel?: PayrollLevel;
    ranking_enabled: boolean;
    ai_agent_enabled: boolean;
    shyfter_talk?: boolean;
    sectionRequiredOnUserCreate?: boolean;
  };
  vacationRequests: boolean;
  homeworking: boolean;
  role?: Role;
  weeklyReports?: {
    id: string;
    name: string;
  }[];
  shifts?: number;
  clockings?: number;
  userRecordId?: string;
  crispIdentity?: string | null;
  userLanguageCode?: string;
  userLang?: string;
  lat?: string;
  lng?: string;
  userSubscription?: boolean;
  trialEndDate?: number;
  countryCode?: string;
  country?: string;
  zip?: string;
  partner?: {
    name?: string;
    logo?: string;
    icon?: string;
    color?: string;
  };
  /** The department works with at least one Outsource agency. */
  outsourceConnected?: boolean;
  /** The department holds demo content rather than a real client's data. */
  demoContent?: boolean;
  /** Outsource agency this department is connected to, when it brands the app with its own logo. */
  outsourceAgency?: {
    id: number;
    name: string;
    logo: string;
  } | null;
  hr_codes: {
    id: string;
    code: string;
    description: string;
  }[];
  onboardingFinishedDate?: string;
  publicUrl?: string;
}
