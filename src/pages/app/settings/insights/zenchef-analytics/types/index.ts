// Response shapes for the Zenchef covers analytics, calibration and rooms endpoints
// (V3 backend: app/Shyfter/Accounting/Integrations/Zenchef/Http/Controllers).
// Costs are null when the user may not see prices.

export interface CoversAnalyticsDay {
  date: string;
  day_of_week: number;
  is_past: boolean;
  covers: number;
  booked_covers: number;
  walk_in_covers: number;
  bookings: number;
  avg_party_size: number | null;
  avg_lead_time_days: number | null;
  no_show_covers: number | null;
  no_show_rate: number | null;
  canceled_covers: number;
  late_canceled_bookings: number;
  planned_staff: number;
  planned_hours: number;
  clocked_staff: number | null;
  clocked_hours: number | null;
  planned_cost: number | null;
  clocked_cost: number | null;
  planned_cost_per_cover: number | null;
  clocked_cost_per_cover: number | null;
  covers_per_planned_hour: number | null;
  covers_per_clocked_hour: number | null;
  planned_hours_per_cover: number | null;
  clocked_hours_per_cover: number | null;
}

export interface CoversAnalyticsSummary {
  covers: number;
  booked_covers: number;
  walk_in_covers: number;
  walk_in_share: number | null;
  bookings: number;
  avg_party_size: number | null;
  avg_lead_time_days: number | null;
  no_show_covers: number;
  no_show_rate: number | null;
  no_show_rate_by_day_of_week: Record<string, number | null>;
  canceled_covers: number;
  late_canceled_bookings: number;
  planned_hours: number;
  clocked_hours: number;
  planned_cost: number | null;
  clocked_cost: number | null;
  planned_cost_per_cover: number | null;
  clocked_cost_per_cover: number | null;
  covers_per_planned_hour: number | null;
  covers_per_clocked_hour: number | null;
}

export interface CoversAnalyticsHour {
  hour: number;
  covers: number;
  walk_in_covers: number;
}

export interface CoversAnalyticsSource {
  source: string;
  covers: number;
  bookings: number;
}

export interface CoversAnalyticsService {
  /** Zenchef service (lunch, dinner...); null for bookings imported before services were stored */
  name: string | null;
  covers: number;
  bookings: number;
  walk_in_covers: number;
  no_show_covers: number;
}

export interface CoversAnalyticsSection {
  section_id: number | null;
  name: string | null;
  covers: number;
  walk_in_covers: number;
  planned_hours: number;
  clocked_hours: number;
  planned_cost: number | null;
  clocked_cost: number | null;
  planned_cost_per_cover: number | null;
  clocked_cost_per_cover: number | null;
}

export interface CoversAnalyticsResponse {
  success: boolean;
  start: string;
  end: string;
  costs_visible: boolean;
  labour_scope: 'department' | 'sections';
  days: CoversAnalyticsDay[];
  summary: CoversAnalyticsSummary;
  hours: CoversAnalyticsHour[];
  sources: CoversAnalyticsSource[];
  services: CoversAnalyticsService[];
  sections: CoversAnalyticsSection[];
}

export interface HeadcountBracket {
  budget: number;
  heads: number;
}

export interface SuggestedBracket {
  start: number;
  end: number;
  staff: number;
}

export interface CalibrationResponse {
  success: boolean;
  observed_covers_per_staff: number | null;
  data_points: number;
  window_weeks: number;
  current_brackets: HeadcountBracket[];
  suggested_brackets: SuggestedBracket[];
  reliable: boolean;
}

export interface ApplyCalibrationBracket {
  end: number;
  staff: number;
}

export interface ZenchefRoom {
  zenchef_room_id: number;
  name: string | null;
  section_id: number | null;
}

export interface ZenchefRoomsResponse {
  rooms: ZenchefRoom[];
  sections: { id: number; name: string }[];
}

export interface ZenchefHistoryImport {
  total: number;
  done: number;
}

export interface ZenchefStatusResponse {
  installed: boolean;
  /** Months of history imported so far; null when no history import is running. */
  history_import: ZenchefHistoryImport | null;
  /** How long a table stays seated: a booking counts in every hour of its meal. */
  meal_minutes: number;
}

export interface ZenchefServicePeriod {
  name: string;
  start: string;
  end: string;
}

export interface ZenchefServicesResponse {
  /** Service periods proposed from the Zenchef services */
  zenchef: ZenchefServicePeriod[];
  /** The department's current service periods */
  existing: ZenchefServicePeriod[];
  /** Whether the planning service view is on for the department */
  service_view_enabled: boolean;
}

export interface ZenchefSetupStatus {
  /** Insight unit = table reservations */
  covers_unit: boolean;
  /** Staff forecast from the insights ("Sur base des tables") */
  staffing_from_covers: boolean;
  /** Number of staff brackets (Besoin en personnel) */
  brackets: number;
  /** Brackets will be calibrated once the history import is done */
  calibration_pending: boolean;
  /** Last requested calibration: 'unreliable' = not enough clocking history, brackets to define by hand */
  calibration: 'applied' | 'unreliable' | null;
  history_import: ZenchefHistoryImport | null;
  configured: boolean;
}

export interface ZenchefSetupApplyResponse extends ZenchefSetupStatus {
  /** Brackets 'applied' now, 'pending' until the history import is done, or 'unreliable' (not enough history) */
  result: 'applied' | 'pending' | 'unreliable';
}
