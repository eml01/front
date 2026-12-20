/**
 * Two decimals is the unit payroll counters run in, for days as for hours. The ledgers keep
 * their full precision; rounding up to whole days happens once, at the close of a period.
 */
export const payrollNumber = (value: any, empty = '—') => {
	if (value == null) {
		return empty;
	}
	const number = Number(value);

	// A subtraction that lands on zero can hand back -0, which prints as "-0" and reads like a
	// figure someone went into the red on. There is one zero on a payroll counter.
	return (number === 0 ? 0 : number).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
};

/** Counters with nothing in them group together at the start of an ascending sort. */
export const compareNumbers = (left: any, right: any) => {
	const a = left == null ? null : Number(left);
	const b = right == null ? null : Number(right);
	if (a === null || b === null) return a === b ? 0 : a === null ? -1 : 1;
	return a - b;
};
