import axios from 'axios';
import { IFrenchLeaveRequestPreview, IPayFranceExport } from './types';

const BASE_URL = `${process.env.REACT_APP_API_URL_V4}/pay-france`;

// Choosing a store in the header reads the whole report as that store. The app keeps the
// choice in localStorage, which is also where the app context reads it from, so every call of
// the module follows it without each of them having to be told.
const getParams = (departmentId: string) => {
	const sectionId = localStorage.getItem('activeSection') || undefined;
	return { params: { departmentId, ...(sectionId ? { sectionId } : {}) } };
};

// Periods
export const fetchPeriods = (departmentId: string) =>
	axios.get(`${BASE_URL}/periods`, getParams(departmentId));

export const fetchPeriod = (departmentId: string, id: number) =>
	axios.get(`${BASE_URL}/periods/${id}`, getParams(departmentId));

export const createPeriod = (departmentId: string, data: Record<string, any>) =>
	axios.post(`${BASE_URL}/periods`, data, getParams(departmentId));

export const updatePeriod = (departmentId: string, id: number, data: Record<string, any>) =>
	axios.put(`${BASE_URL}/periods/${id}`, data, getParams(departmentId));

export const deletePeriod = (departmentId: string, id: number) =>
	axios.delete(`${BASE_URL}/periods/${id}`, getParams(departmentId));

export const calculatePeriod = (departmentId: string, id: number) =>
	axios.post(`${BASE_URL}/periods/${id}/calculate`, {}, getParams(departmentId));

export const lockPeriod = (departmentId: string, id: number) =>
	axios.post(`${BASE_URL}/periods/${id}/lock`, {}, getParams(departmentId));

export const unlockPeriod = (departmentId: string, id: number) =>
	axios.post(`${BASE_URL}/periods/${id}/unlock`, {}, getParams(departmentId));

// Worked Hours
export const fetchWorkedHours = (departmentId: string, periodId: number) =>
	axios.get(`${BASE_URL}/periods/${periodId}/worked-hours`, getParams(departmentId));

export const fetchWorkedHourDetail = (departmentId: string, periodId: number, employeeId: number) =>
	axios.get(`${BASE_URL}/periods/${periodId}/worked-hours/${employeeId}`, getParams(departmentId));

export const fetchDailyDetails = (departmentId: string, periodId: number, employeeId: number) =>
	axios.get(`${BASE_URL}/periods/${periodId}/worked-hours/${employeeId}/daily`, getParams(departmentId));

// Absences
export const fetchAbsences = (departmentId: string, periodId: number) =>
	axios.get(`${BASE_URL}/periods/${periodId}/absences`, getParams(departmentId));

export const fetchAbsenceTypes = (departmentId: string) =>
	axios.get(`${BASE_URL}/absence-types`, getParams(departmentId));

// Bonuses
export const fetchBonuses = (departmentId: string, periodId: number) =>
	axios.get(`${BASE_URL}/periods/${periodId}/bonuses`, getParams(departmentId));

export const addBonus = (departmentId: string, periodId: number, data: Record<string, any>) =>
	axios.post(`${BASE_URL}/periods/${periodId}/bonuses`, data, getParams(departmentId));

export const updateBonus = (departmentId: string, periodId: number, bonusId: number, data: Record<string, any>) =>
	axios.put(`${BASE_URL}/periods/${periodId}/bonuses/${bonusId}`, data, getParams(departmentId));

export const deleteBonus = (departmentId: string, periodId: number, bonusId: number) =>
	axios.delete(`${BASE_URL}/periods/${periodId}/bonuses/${bonusId}`, getParams(departmentId));

export const fetchBonusTemplates = (departmentId: string) =>
	axios.get(`${BASE_URL}/bonus-templates`, getParams(departmentId));

// Meals
export const fetchMeals = (departmentId: string, periodId: number) =>
	axios.get(`${BASE_URL}/periods/${periodId}/meals`, getParams(departmentId));

export const calculateMeals = (departmentId: string, periodId: number) =>
	axios.post(`${BASE_URL}/periods/${periodId}/meals/calculate`, {}, getParams(departmentId));

export const updateEmployeeMeal = (departmentId: string, periodId: number, mealId: number, data: Record<string, unknown>) =>
	axios.put(`${BASE_URL}/periods/${periodId}/meals/${mealId}`, data, getParams(departmentId));

export const fetchMealDailyDetails = (departmentId: string, periodId: number, mealId: number) =>
	axios.get(`${BASE_URL}/periods/${periodId}/meals/${mealId}/daily`, getParams(departmentId));

export const fetchMealConfig = (departmentId: string) =>
	axios.get(`${BASE_URL}/meal-config`, getParams(departmentId));

export const updateMealConfig = (departmentId: string, data: Record<string, unknown>) =>
	axios.put(`${BASE_URL}/meal-config`, data, getParams(departmentId));

// Meal Rules
export const fetchMealRules = (departmentId: string) =>
	axios.get(`${BASE_URL}/meal-rules`, getParams(departmentId));

export const createMealRule = (departmentId: string, data: Record<string, unknown>) =>
	axios.post(`${BASE_URL}/meal-rules`, data, getParams(departmentId));

export const updateMealRule = (departmentId: string, ruleId: number, data: Record<string, unknown>) =>
	axios.put(`${BASE_URL}/meal-rules/${ruleId}`, data, getParams(departmentId));

export const deleteMealRule = (departmentId: string, ruleId: number) =>
	axios.delete(`${BASE_URL}/meal-rules/${ruleId}`, getParams(departmentId));

export const reorderMealRules = (departmentId: string, ids: number[]) =>
	axios.put(`${BASE_URL}/meal-rules/reorder`, { ids }, getParams(departmentId));

// Export
// `splitBySection` returns a zip holding one file per establishment (section)
// instead of a single file covering the whole department.
export const exportPeriod = (
	departmentId: string,
	periodId: number,
	format: string,
	splitBySection = false,
	// Set once the employer has read which salariés go out with counters that are short.
	acknowledgeIncompleteLeave = false,
	// Set once they have read which payroll saisies the file will leave empty.
	acknowledgeMissingInputs = false,
	// The salariés picked for the file, or null for everyone in the report.
	employeeIds: number[] | null = null,
) =>
	axios.post<{ export: IPayFranceExport }>(
		`${BASE_URL}/periods/${periodId}/export`,
		{
			format,
			split_by_section: splitBySection,
			acknowledge_incomplete_leave: acknowledgeIncompleteLeave,
			acknowledge_missing_inputs: acknowledgeMissingInputs,
			...(employeeIds ? { employee_ids: employeeIds } : {}),
		},
		getParams(departmentId),
	);

// One salarié's paid leave as the ledger holds it, outside any report, for their profile.
export const fetchEmployeeLeaveBalance = (departmentId: string, employeeId: string | number) =>
	axios.get(`${BASE_URL}/leave/employees/${employeeId}/balance`, getParams(departmentId));

// What a pending leave request would take out of that ledger, in days, for the manager about
// to grant it. An establishment outside the module answers 403 or 404 and the caller shows
// nothing, which is how every other call of this module is walled off.
export const fetchLeaveRequestPreview = (
	departmentId: string,
	employeeId: string | number,
	request: { dayoff_type_id: string | number; start: string; end: string; full_day: boolean },
) =>
	axios.get<IFrenchLeaveRequestPreview>(`${BASE_URL}/leave/employees/${employeeId}/request-preview`, {
		params: { ...getParams(departmentId).params, ...request },
	});

// The history of what was handed to payroll, and the row an open screen follows while its
// file is being built.
export const fetchExports = (departmentId: string, periodId: number) =>
	axios.get<{ exports: IPayFranceExport[] }>(`${BASE_URL}/periods/${periodId}/exports`, getParams(departmentId));

// Config
export const fetchConfig = (departmentId: string) =>
	axios.get(`${BASE_URL}/config`, getParams(departmentId));

export const updateConfig = (departmentId: string, data: Record<string, any>) =>
	axios.put(`${BASE_URL}/config`, data, getParams(departmentId));

export const fetchExportMappings = (departmentId: string, format?: string) =>
	axios.get(`${BASE_URL}/export-mappings`, {
		params: { departmentId, ...(format ? { format } : {}) },
	});

export const saveExportMappings = (departmentId: string, data: Record<string, any>) =>
	axios.post(`${BASE_URL}/export-mappings`, data, getParams(departmentId));

export const saveExportMapping = (departmentId: string, data: Record<string, any>) =>
	axios.post(`${BASE_URL}/export-mappings/single`, data, getParams(departmentId));

// Conventions & merged rules
export const fetchConventions = (departmentId: string) =>
	axios.get(`${BASE_URL}/conventions`, getParams(departmentId));

export const fetchMergedRules = (departmentId: string) =>
	axios.get(`${BASE_URL}/merged-rules`, getParams(departmentId));

// Alerts
export const fetchAlerts = (departmentId: string, periodId: number) =>
	axios.get(`${BASE_URL}/periods/${periodId}/alerts`, getParams(departmentId));

export const generateAlerts = (departmentId: string, periodId: number) =>
	axios.post(`${BASE_URL}/periods/${periodId}/alerts/generate`, {}, getParams(departmentId));

export const acknowledgeAlert = (departmentId: string, alertId: number, comment?: string) =>
	axios.post(`${BASE_URL}/alerts/${alertId}/acknowledge`, { comment }, getParams(departmentId));

export const fetchAlertDetail = (departmentId: string, alertId: number) =>
	axios.get(`${BASE_URL}/alerts/${alertId}/detail`, getParams(departmentId));

export const fetchFranceAccess = (departmentId: string) => axios.get(`${BASE_URL}/access`, getParams(departmentId));
export const saveEmployeeNote = (departmentId: string, periodId: number, employeeId: number, comment: string | null) => axios.put(`${BASE_URL}/periods/${periodId}/employees/${employeeId}/note`, { comment }, getParams(departmentId));

export const fetchLeavePolicy = (departmentId: string) => axios.get(`${BASE_URL}/leave-policy`, getParams(departmentId));
export const saveLeavePolicy = (departmentId: string, data: any) => axios.put(`${BASE_URL}/leave-policy`, data, getParams(departmentId));
// Starts the leave tracking over: the rules and the rights accrued against them go together,
// so the word is typed out rather than clicked.
export const resetLeavePolicy = (departmentId: string) =>
	axios.delete(`${BASE_URL}/leave-policy`, { ...getParams(departmentId), data: { confirm: 'REINITIALISER' } });
export const acquireLeave = (departmentId: string, through: string, simulate: boolean) => axios.post(`${BASE_URL}/leave/acquire`, { through, simulate }, getParams(departmentId));
export const fetchLeaveBalances = (departmentId: string, periodId: number) => axios.get(`${BASE_URL}/periods/${periodId}/leave-balances`, getParams(departmentId));
export const saveLeaveOpening = (departmentId: string, employeeId: number, data: any) => axios.put(`${BASE_URL}/leave/employees/${employeeId}/opening`, data, getParams(departmentId));
export const saveLeaveMovement = (departmentId: string, employeeId: number, data: any) => axios.put(`${BASE_URL}/leave/employees/${employeeId}/movement`, data, getParams(departmentId));
export const fetchLeaveHistory = (departmentId: string, employeeId: number) => axios.get(`${BASE_URL}/leave/employees/${employeeId}/history`, getParams(departmentId));

export const fetchReportInputs = (departmentId: string, periodId: number, employeeId: number) => axios.get(`${BASE_URL}/periods/${periodId}/employees/${employeeId}/report-inputs`, getParams(departmentId));
export const saveReportInputs = (departmentId: string, periodId: number, employeeId: number, data: any) => axios.put(`${BASE_URL}/periods/${periodId}/employees/${employeeId}/report-inputs`, data, getParams(departmentId));

export const synchronizeLeave = (departmentId: string, through: string, simulate: boolean, periodId?: number, skipInvalid = false) => axios.post(`${BASE_URL}/leave/synchronize`, { through, simulate, period_id: periodId, skip_invalid: skipInvalid }, getParams(departmentId));

// Rest owed for overtime: replacement rest, and the counterpart beyond the contingent.
export const fetchRestBalances = (departmentId: string, periodId: number) => axios.get(`${BASE_URL}/periods/${periodId}/rest-balances`, getParams(departmentId));
export const fetchRestStatements = (departmentId: string, periodId: number, split = false) => axios.get(`${BASE_URL}/periods/${periodId}/rest-statements`, { params: { departmentId, split: split ? 1 : 0 }, responseType: 'blob' });
export const prepareRest = (departmentId: string, periodId: number) => axios.post(`${BASE_URL}/periods/${periodId}/rest-prepare`, {}, getParams(departmentId));
export const saveRestMovement = (departmentId: string, employeeId: number, data: any) => axios.put(`${BASE_URL}/rest/employees/${employeeId}/movement`, data, getParams(departmentId));
export const fetchRestHistory = (departmentId: string, employeeId: number) => axios.get(`${BASE_URL}/rest/employees/${employeeId}/history`, getParams(departmentId));

export const prepareLeave = (departmentId: string, periodId: number) => axios.post(`${BASE_URL}/periods/${periodId}/leave-prepare`, {}, getParams(departmentId));
