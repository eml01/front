import moment from 'moment';

export interface ReferencePeriodChoice {
	value: string;
	label: string;
}

export interface RecordedOpening {
	acquired: number;
	taken: number;
	reason: string;
}

const period = (start: moment.Moment, marker: string): ReferencePeriodChoice => ({
	value: start.format('YYYY-MM-DD'),
	label:
		`Du ${start.format('DD/MM/YYYY')} au ${start.clone().add(1, 'year').subtract(1, 'day').format('DD/MM/YYYY')}` +
		` (${marker})`,
});

/**
 * The opening balance already recorded for one acquisition period, or null when there is none.
 *
 * The ledger never rewrites a movement: a correction is appended and a source's contribution is
 * the sum of its rows. So what somebody entered is that sum, and a screen has to show it back
 * before offering to change it. A balance set back to nothing reads as none, which is how it is
 * taken back.
 */
export const recordedOpening = (manual?: any[], referenceStart?: string): RecordedOpening | null => {
	const rows = (manual ?? []).filter(
		(row) => row.reference_start === referenceStart && String(row.source ?? '').startsWith('opening:'),
	);
	if (!rows.length) {
		return null;
	}
	const total = (source: string) =>
		Math.round(rows.filter((row) => row.source === source).reduce((sum, row) => sum + Number(row.quantity), 0) * 100) /
		100;
	const acquired = total('opening:acquired');
	// Negating an empty sum gives -0, which is not a quantity anybody entered.
	const taken = total('opening:taken') === 0 ? 0 : -total('opening:taken');
	if (acquired === 0 && taken === 0) {
		return null;
	}

	return { acquired, taken, reason: rows[rows.length - 1]?.reason ?? '' };
};

/**
 * The two acquisition periods a solde de départ may be entered on: the one under way when the
 * establishment started tracking, and the one before it.
 *
 * Both exist on the last payslip. N-1 carries the balance handed over; N carries the months of
 * the period in progress that precede the takeover, which the report does not accrue because it
 * only counts from the cutover. Anything after that is calculated, so nothing else is offered.
 *
 * Both are read from the takeover date, not from today: this is a reprise of what came before
 * Shyfter, and the dates in the label are what the reader goes by.
 */
export const openingReferencePeriods = (policy?: any): ReferencePeriodChoice[] => {
	if (!policy?.reference_month || !policy?.start_date) {
		return [];
	}
	const start = moment(policy.start_date);
	const current = moment(policy.start_date)
		.month(Number(policy.reference_month) - 1)
		.startOf('month');
	if (current.isAfter(start, 'day')) {
		current.subtract(1, 'year');
	}

	return [period(current.clone().subtract(1, 'year'), 'N-1'), period(current, 'N')];
};

/**
 * What the period field offers: those two, plus any other period still carrying a balance
 * entered before the rule was narrowed.
 *
 * Those extras are listed so they can be taken back rather than stranded on a screen that no
 * longer reaches them. The server accepts a figure on the two only; on the others, zeros.
 */
export const referencePeriodChoices = (policy?: any, manual?: any[]): ReferencePeriodChoice[] => {
	const allowed = openingReferencePeriods(policy);
	const known = allowed.map((choice) => choice.value);
	const strays = Array.from(new Set((manual ?? []).map((row) => String(row.reference_start))))
		.filter((start) => !known.includes(start) && recordedOpening(manual, start))
		.sort()
		.reverse()
		.map((start) => period(moment(start), 'à retirer'));

	return [...allowed, ...strays];
};
