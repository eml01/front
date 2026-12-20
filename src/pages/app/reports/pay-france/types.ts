export type CalculationMethod = 'weekly' | 'monthly_smoothing';
export type CalculationBase = 'planning' | 'clocking';
export type PeriodStatus = 'draft' | 'locked' | 'exported';
export type AbsenceCategory = 'paid' | 'unpaid' | 'compensated';
export type AbsenceUnit = 'hours' | 'days';
export type BonusType = 'occasional' | 'recurring';
export type MealType = 'AN' | 'ICN' | 'PP' | 'TR';
export type RuleMealType = 'AN' | 'PP' | 'TR';
export type MealCalculationMethod = 'per_day' | 'per_shift' | 'advanced';
export type DayType = 'worked' | 'absence' | 'holiday' | 'rest';

export interface IPayFranceConfig {
	id: number;
	department_id: number;
	default_method: CalculationMethod;
	default_base: CalculationBase;
	weekly_contract_ref: number;
	/** ISO day the payroll week starts on, 1 Monday to 7 Sunday. */
	week_start_day: number;
	/** How overtime is settled: paid, replaced by rest, or premium only. */
	overtime_settlement: 'paid' | 'rest' | 'premium_rest';
	rcr_basis: string | null;
	annual_contingent: number | null;
	company_headcount: number | null;
	may_first_rate: number;
	holiday_rate: number;
	collective_agreement_id: number | null;
}

export interface ISlot {
	slot_number: number;
	range_start: string;
	range_end: string;
	rate_percent: number;
}

export interface IComplementarySlot {
	slot_number: number;
	rate_percent: number;
	threshold_hours: number | null;
}

export interface IAbsenceType {
	id: number;
	department_id: number;
	dayoff_type_id: number;
	category: AbsenceCategory;
	subcategory: string | null;
	unit: AbsenceUnit;
	deducts_from_worked: boolean;
	position: number;
	is_active: boolean;
	dayoff?: { id: number; name: string; shortcode: string };
}

export interface IBonusTemplate {
	id: number;
	department_id: number;
	name: string;
	code: string;
	type: BonusType;
	default_amount: number | null;
	is_active: boolean;
}

export interface IPeriod {
	id: number;
	department_id: number;
	calculation_method: CalculationMethod;
	calculation_base: CalculationBase;
	start_date: string;
	end_date: string;
	effective_start: string | null;
	effective_end: string | null;
	status: PeriodStatus;
	locked_at: string | null;
	locked_by: number | null;
	locked_by_user?: { id: number; firstname: string; lastname: string };
	exported_at: string | null;
	export_format: string | null;
	notes: string | null;
	categories?: IPeriodCategory[];
	holidays?: IPeriodHoliday[];
	worked_hours_count?: number;
	worked_hours?: IWorkedHour[];
	absences?: IAbsence[];
	bonuses?: IBonus[];
	employee_meals?: IEmployeeMeal[];
	created_at: string;
	updated_at: string;
}

export interface IPeriodCategory {
	id: number;
	period_id: number;
	user_category_id: number;
	user_category?: { id: number; name: string };
}

export interface IPeriodHoliday {
	date: string;
	name: string;
}

export interface IOvertimeTier {
	slot_number: number;
	slot_type: string;
	rate_percent: number;
	hours: number;
}

export interface INightBreakdown {
    slot_number: number;
    range_start: string;
    range_end: string;
    rate_percent: number;
    hours: number;
}
export interface IAbsenceEpisode {
    shift_id: number;
    start_date: string;
    end_date: string;
    original_start_date: string;
    original_end_date: string;
    hours: number;
    days: number;
}

export interface IWorkedHour {
    night_breakdown?: INightBreakdown[] | null;
	comment?: string | null;
	id: number;
	period_id: number;
	employee_id: number;
	employee?: IEmployee;
	contract_hours: number;
	worked_hours: number;
	normal_hours: number;
	missing_hours: number;
	holiday_hours: number;
	sunday_hours: number;
	is_partial_month: boolean;
	calculated_at: string;
	overtime_results?: IOvertimeResult[];
	daily_details?: IDailyDetail[];
}

export interface IOvertimeResult {
	id: number;
	worked_hour_id: number;
	slot_number: number;
	slot_type: string;
	hours: number;
}

export interface IDailyDetail {
    night_breakdown?: INightBreakdown[] | null;
	id: number;
	worked_hour_id: number;
	date: string;
	day_type: DayType;
	worked_hours: number;
	absence_type_id: number | null;
	absence_hours: number;
	night_hours: number;
	sunday_hours: number;
	is_holiday: boolean;
	shift_ids: number[] | null;
	absence_type?: IAbsenceType;
}

export interface IAbsence {
    episodes?: IAbsenceEpisode[] | null;
	id: number;
	period_id: number;
	employee_id: number;
	employee?: IEmployee;
	absence_type_id: number;
	absence_type?: IAbsenceType;
	total_hours: number;
	total_days: number;
	is_paid: boolean;
}

export interface IBonus {
	id: number;
	period_id: number;
	employee_id: number;
	employee?: IEmployee;
	bonus_template_id: number;
	template?: IBonusTemplate;
	amount: number;
	quantity: number;
	notes: string | null;
	created_by: number;
	creator?: { id: number; firstname: string; lastname: string };
	created_at: string;
}

export interface IEmployeeProfile {
	first_name: string;
	last_name: string;
	name?: string;
}

export interface IUserCategory {
	id: number;
	name: string;
}

export interface IProfileHr {
	id: number;
	record_id: number;
	workContractStart: string | null;
	workContractEnd: string | null;
	user_type: number | null;
	user_category?: IUserCategory;
}

export interface IEmployee {
	id: number;
	profile?: IEmployeeProfile;
	hr_profiles?: IProfileHr[];
}

/**
 * Pick the correct profile_hr for a period based on contract dates.
 * Fallback: latest profile (highest id).
 */
export const getEmployeeCategory = (employee?: IEmployee, periodStart?: string, periodEnd?: string): string => {
	const profiles = employee?.hr_profiles ?? [];
	if (profiles.length === 0) return '';

	// Try to find a profile whose contract covers the period
	if (periodStart) {
		const matching = profiles.find((p) => {
			if (!p.workContractStart) return false;
			const start = p.workContractStart;
			const end = p.workContractEnd;
			return start <= periodStart && (!end || end >= (periodEnd ?? periodStart));
		});
		if (matching?.user_category?.name) return matching.user_category.name;
	}

	// Fallback: latest profile by id
	const sorted = [...profiles].sort((a, b) => b.id - a.id);
	return sorted[0]?.user_category?.name ?? '';
};

/** Helper to extract employee display name — returns "NOM Prénom" format + category */
export const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

export const getEmployeeName = (
	employee?: IEmployee,
	periodStart?: string,
	periodEnd?: string,
): { firstname: string; lastname: string; fullName: string; category: string } => {
	const p = employee?.profile;
	const firstname = p?.first_name ?? '';
	const lastname = p?.last_name ?? '';
	const fullName = `${lastname.toUpperCase()} ${firstname}`.trim();
	const category = getEmployeeCategory(employee, periodStart, periodEnd);
	return { firstname, lastname, fullName: fullName || `#${employee?.id ?? '?'}`, category };
};

export interface IMealConfig {
	id: number;
	department_id: number;
	meal_type: MealType;
	amount_per_meal: number;
	calculation_method: MealCalculationMethod;
	lunch_start: string;
	lunch_end: string;
	dinner_start: string;
	dinner_end: string;
	breakfast_enabled: boolean;
	breakfast_start: string | null;
	breakfast_end: string | null;
	tr_face_value: number | null;
	tr_employer_pct: number | null;
	advanced_criteria: Record<string, unknown>[] | null;
	is_active: boolean;
}

export interface IMealRuleConditions {
	roles: number[];
	establishments: number[];
	contract_types: string[];
	tags: string[];
}

export interface IMealRule {
	id: number;
	department_id: number;
	name: string;
	priority: number;
	meal_type: RuleMealType;
	amount_per_meal: number;
	icn_amount_per_meal: number | null;
	icn_auto_generate: boolean;
	calculation_method: MealCalculationMethod;
	lunch_start: string;
	lunch_end: string;
	dinner_start: string;
	dinner_end: string;
	breakfast_enabled: boolean;
	breakfast_start: string | null;
	breakfast_end: string | null;
	tr_face_value: number | null;
	tr_employer_pct: number | null;
	advanced_criteria: Record<string, unknown>[] | null;
	conditions: IMealRuleConditions | null;
	is_default: boolean;
	is_active: boolean;
	created_at: string;
	updated_at: string;
}

export interface IMealRuleGroupSubtotals {
	meals_due: number;
	an_amount: number;
	icn_amount: number;
	pp_amount: number;
	tr_count: number;
	tr_employer_amount: number;
	total_amount: number;
}

export interface IMealRuleGroup {
	rule_id: number;
	rule_name: string;
	meal_type: MealType;
	amount: number;
	conditions: IMealRuleConditions | null;
	is_default: boolean;
	employees: IEmployeeMeal[];
	subtotals: IMealRuleGroupSubtotals;
}

export interface IMealsGroupedResponse {
	groups: IMealRuleGroup[];
	uncovered_employees: IEmployeeMeal[];
	totals: {
		total_employees: number;
		total_amount: number;
	};
}

export interface IEmployeeMeal {
	id: number;
	period_id: number;
	employee_id: number;
	employee?: IEmployee;
	meal_rule_id: number | null;
	applied_meal_type: MealType | null;
	meal_rule?: IMealRule;
	meals_due: number;
	meals_taken: number | null;
	compensatory_meals: number;
	an_amount: number;
	icn_amount: number;
	pp_amount: number;
	tr_count: number;
	tr_employer_amount: number;
	tr_employee_amount: number;
	total_amount: number;
	is_manually_adjusted: boolean;
}

export interface IMealDailyDetail {
	id: number;
	work_date: string;
	meals_due: number;
	lunch_eligible: boolean;
	dinner_eligible: boolean;
	breakfast_eligible: boolean;
	calculation_reason: string | null;
}

export interface IWorkedHoursResponse {
	worked_hours: IWorkedHour[];
}

export interface IAbsencesResponse {
	absences: IAbsence[];
}

export interface IBonusesResponse {
	bonuses: IBonus[];
}

export interface IEmployeeDetailResponse {
	worked_hour: IWorkedHour;
}

export interface IConfigResponse {
	config: IPayFranceConfig | null;
	overtime_slots: ISlot[];
	complementary_slots: IComplementarySlot[];
	night_slots: ISlot[];
	absence_types: IAbsenceType[];
}

// Alerts
export type AlertLevel = 'critical' | 'warning' | 'info';

export type AlertSource = 'legal' | 'convention';

export interface IAlert {
	id: number;
	employee_id: number;
	employee_name: string;
	employee_image: string | null;
	rule_code: string;
	rule_label: string;
	article_code: string | null;
	source: AlertSource;
	convention_article: string | null;
	level: AlertLevel;
	actual_value: number;
	threshold_value: number;
	context: string | null;
	is_acknowledged: boolean;
	acknowledged_at: string | null;
	acknowledgment_comment: string | null;
}

export interface IAlertDetail extends IAlert {
	description: string | null;
	threshold_unit: string | null;
	acknowledged_by: number | null;
}

export interface IConvention {
	id: number;
	ca_id: string;
	name: string;
	label: string;
}

export interface IMergedRule {
	code: string;
	label: string;
	article_code: string;
	threshold_value: number;
	threshold_unit: string;
	period_type: string;
	source: AlertSource;
	legal_threshold: number;
	convention_threshold: number | null;
	convention_article: string | null;
	convention_name: string | null;
}

export interface IAlertCounts {
	critical: number;
	warning: number;
	info: number;
	total: number;
	unacknowledged_critical?: number;
}

export interface IAlertsResponse {
	alerts: IAlert[];
	counts: IAlertCounts;
}

/** One file somebody asked the report for, and what became of it. */
export interface IPayFranceExport {
	id: number;
	status: 'queued' | 'running' | 'needs_confirmation' | 'ready' | 'failed';
	format: string;
	split_by_section: boolean;
	section_id: number | null;
	/** The salariés picked for the file, or null when it carries the whole report. */
	employee_ids?: number[] | null;
	filename: string | null;
	/** 'leave' or 'inputs' when the employer can waive what stopped it. */
	blocked_by: 'leave' | 'inputs' | null;
	messages: string[] | null;
	acknowledged_leave: boolean;
	acknowledged_inputs: boolean;
	requested_by: number;
	requested_by_name?: string | null;
	created_at: string | null;
	download_url: string | null;
}

/**
 * What a pending paid leave request would take out of the ledger, in days.
 *
 * `tracked` false: the establishment never activated the leave tracking, so the payroll module
 * holds no rights and says nothing. `applies` false: the requested absence is not a congé payé
 * under the establishment's rules, and another counter governs it.
 */
export interface IFrenchLeaveRequestPreview {
  tracked: boolean;
  applies?: boolean;
  /** The day the leave starts: the rights are read as they stand then, not as they stand today. */
  as_of?: string;
  unit?: 'ouvrables' | 'ouvres';
  days?: number;
  available?: number;
  remaining?: number;
  shortfall?: number;
  /** Null while no validated work follows the leave: the count can then only grow. */
  resumption?: string | null;
}
