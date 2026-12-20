import { payrollNumber } from './format';

export interface TakenBreakdown {
	/** Days already taken on the last payslip before the takeover, entered with the solde de départ. */
	payslip: number;
	/** Leave approved in the planning since the takeover. */
	planning: number;
	/** Days deducted by hand with a movement. */
	byHand: number;
}

const round = (value: number) => Math.round(value * 100) / 100 || 0;

const sum = (rows: any[]) => rows.reduce((total, row) => total + Number(row.quantity), 0);

/**
 * Where the days counted as taken on one acquisition period come from.
 *
 * The ledger reports a single "Pris" per period, and it mixes three things: the days a payslip
 * said were already taken, the leave approved in the planning since the takeover, and anything
 * deducted by hand. Leave is charged to the oldest period first, so a N-1 that received a solde
 * de départ can read "25 acquis, 25 pris" a few months later, and that was read as the balance
 * having been saved wrong (BUG-4975). The planning share is what is left once the other two are
 * accounted for: its movements are not among the hand-written rows the ledger hands back.
 *
 * `asOf` is the date the counters are read at: a movement dated after it is reserved, not taken.
 */
export const takenBreakdown = (
	taken: number | null | undefined,
	manual: any[] | undefined,
	referenceStart: string | undefined,
	asOf: string | undefined,
): TakenBreakdown => {
	const rows = (manual ?? []).filter((row) => row.reference_start === referenceStart);
	const payslip = round(-sum(rows.filter((row) => row.source === 'opening:taken')));
	const byHand = round(
		-sum(
			rows.filter(
				(row) =>
					String(row.source ?? '').startsWith('request:') &&
					row.kind === 'consumption' &&
					(!asOf || String(row.effective_date) <= asOf),
			),
		),
	);
	const planning = Math.max(0, round(Number(taken ?? 0) - payslip - byHand));

	return { payslip, planning, byHand };
};

/** The same, in words, or null when nothing was taken. */
export const describeTaken = (breakdown: TakenBreakdown): string | null => {
	const parts = [
		breakdown.planning > 0 ? `${payrollNumber(breakdown.planning)} posés au planning` : null,
		breakdown.payslip > 0 ? `${payrollNumber(breakdown.payslip)} repris du bulletin` : null,
		breakdown.byHand > 0 ? `${payrollNumber(breakdown.byHand)} saisis à la main` : null,
	].filter(Boolean);

	return parts.length ? parts.join(' · ') : null;
};

/** Why a N-1 fills up with leave taken after the takeover. */
export const TAKEN_ORDER =
	'Les congés posés sont imputés sur les droits les plus anciens en premier : N-1, puis N.';
