import { WarningOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import moment from 'moment';
import React from 'react';
import styled from 'styled-components';
import { payrollNumber } from '../format';

interface Props {
	className?: string;
	/** The ledger's `manual` rows: what a human wrote, as against what the calculation produced. */
	entries?: any[];
	/** Spelled out where there is room; on a dense row the icon alone carries it. */
	label?: string;
}

/** Each hand-written movement, in the words of a payroll statement rather than the ledger's keys. */
const describe = (entry: any): string => {
	const days = payrollNumber(Math.abs(entry.quantity));
	const period = moment(entry.reference_start).format('DD/MM/YYYY');
	if (entry.kind === 'opening') {
		return `Solde de départ (période du ${period}) : ${days} j acquis`;
	}
	// An opening balance states the days already taken as a consumption, which is not the same
	// thing as a day somebody deducted by hand later on.
	if (entry.source === 'opening:taken') {
		return `Solde de départ (période du ${period}) : ${days} j déjà pris`;
	}
	if (entry.kind === 'reservation') {
		return `${days} j réservés`;
	}

	return entry.quantity < 0 ? `${days} j retirés du solde` : `${days} j ajoutés au solde`;
};

/**
 * One line per movement that still stands, rather than one per row of the ledger.
 *
 * A correction is appended, never rewritten: twelve days entered then taken back is a +12 and a
 * -12, and printing both listed a solde de départ twice over, including periods the reader had
 * just deleted. A source's contribution is the sum of its rows; a source summing to nothing is
 * no longer there and is not shown. The kind is part of the key, so a request that moved from a
 * reservation to a consumption does not net one against the other.
 */
const standing = (entries: any[]): any[] => {
	const groups = new Map<string, any>();
	entries.forEach((entry) => {
		const key = `${entry.reference_start}|${entry.source}|${entry.kind}`;
		// The latest row carries the date and the reason the reader needs: the correction, not
		// the figure it corrects.
		groups.set(key, { ...entry, quantity: (groups.get(key)?.quantity ?? 0) + Number(entry.quantity) });
	});

	// Below a hundredth of a day nothing is left: the counters are shown to two decimals.
	return [...groups.values()].filter((entry) => Math.abs(entry.quantity) >= 0.005);
};

/**
 * Says that a counter was written by a human.
 *
 * A balance somebody corrected must not read like one the calculation produced: the reader has to
 * know which figure to trust and what to check against the payslip. The ledger keeps those entries
 * apart for that reason, and every screen showing the counters says it the same way.
 */
const ManualEntriesFlag: React.FC<Props> = ({ className, entries, label }) => {
	const rows = standing(entries ?? []);
	if (!rows.length) return null;

	return (
		<Tooltip
			overlayStyle={{ maxWidth: 380 }}
			title={
				<div>
					<div style={{ fontWeight: 600, marginBottom: 4 }}>Saisi à la main</div>
					{rows.map((entry: any, index: number) => (
						<div key={index} style={{ marginBottom: 4 }}>
							{describe(entry)} le {moment(entry.effective_date).format('DD/MM/YYYY')}
							{entry.reason ? ' — ' + entry.reason : ''}
						</div>
					))}
				</div>
			}
		>
			<span className={className}>
				<WarningOutlined />
				{label && <span className="label">{label}</span>}
			</span>
		</Tooltip>
	);
};

export default styled(ManualEntriesFlag)`
	display: inline-flex;
	align-items: center;
	gap: 5px;
	color: #d97706;
	font-size: 14px;
	cursor: help;

	.label {
		font-size: 12px;
	}
`;
