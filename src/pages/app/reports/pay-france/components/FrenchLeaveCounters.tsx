import colors from '@/styles/colors';
import { Tooltip } from 'antd';
import moment from 'moment';
import React from 'react';
import styled from 'styled-components';
import { payrollNumber } from '../format';
import { describeTaken, TAKEN_ORDER, takenBreakdown } from '../leaveTaken';
import ManualEntriesFlag from './ManualEntriesFlag';

interface Props {
	className?: string;
	/** The ledger's answer, as useFrenchLeaveLedger reads it. Nothing is rendered without one. */
	balance?: any;
}

const UNITS: Record<string, string> = { ouvrables: 'jours ouvrables', ouvres: 'jours ouvrés' };

/**
 * A salarié's paid leave as the payroll ledger holds it, on their profile.
 *
 * In days, never hours: L3141-3 fixes the right at two and a half jours ouvrables a month, and
 * the Cour de cassation counts them the same way for a part timer, over the six ouvrables of the
 * week (soc. 10 September 2025, 23-22.732). An hour counter would take a week of leave off a
 * half timer as twenty hours where a full timer loses thirty five, which is the reduction that
 * ruling forbids.
 *
 * Shown only where it is the truth: a French establishment that turned the tracking on, where it
 * replaces the leave allotments of the profile rather than sitting beside them.
 *
 * The dashboard card centres its content and leaves this column around 300px, so the figures are
 * stacked per reference period rather than laid out in a table: a table's five columns wrapped
 * the dates over three lines.
 */
const FrenchLeaveCounters: React.FC<Props> = ({ className, balance: data }) => {
	if (!data?.tracked) return null;

	const balance = data.balance ?? {};
	const period = (key: 'n' | 'n1') => {
		const reference = data.reference_periods?.[key];

		return reference
			? `${moment(reference.start).format('DD/MM/YYYY')} au ${moment(reference.end).format('DD/MM/YYYY')}`
			: '';
	};

	const rows = (['n1', 'n'] as const).map((key) => {
		const figures = balance[key] ?? {};

		return {
			key,
			label: key === 'n1' ? 'N-1' : 'N',
			range: period(key),
			...figures,
			// "Pris" on its own read as the solde de départ having been saved wrong: say what it holds.
			takenFrom: describeTaken(
				takenBreakdown(figures.taken, balance.manual, data.reference_periods?.[key]?.start, data.as_of),
			),
		};
	});

	return (
		<div className={className}>
			<header>
				<h4>Congés payés</h4>
				<Tooltip title="Les congés payés se décomptent en jours et non en heures : deux jours et demi ouvrables par mois de travail effectif (L3141-3). Ce compteur est tenu par le rapport de paie et ne se saisit pas ici.">
					<span className="unit">{UNITS[data.unit] ?? data.unit}</span>
				</Tooltip>
			</header>
			{rows.map((row) => (
				<div className="period" key={row.key}>
					<div className="period-head">
						<span className="name">{row.label}</span>
						{row.range && <span className="range">{row.range}</span>}
						<span className="solde">
							{payrollNumber(row.balance)} <small>solde</small>
						</span>
					</div>
					<div className="figures">
						<span>
							Acquis <b>{payrollNumber(row.acquired)}</b>
						</span>
						<span>
							Pris <b>{payrollNumber(row.taken)}</b>
						</span>
						<span>
							Réservés <b>{payrollNumber(row.reserved)}</b>
						</span>
					</div>
					{row.takenFrom && (
						<Tooltip title={TAKEN_ORDER}>
							<p className="taken-from">Pris : {row.takenFrom}</p>
						</Tooltip>
					)}
				</div>
			))}
			<p className="total">
				Disponible : <strong>{payrollNumber(balance.available)}</strong>
				{balance.expired > 0 && <span className="expired"> · Périmés : {payrollNumber(balance.expired)}</span>}
				<span className="as-of"> au {moment(data.as_of).format('DD/MM/YYYY')}</span>
			</p>
			{/* A counter somebody wrote must not read like one the calculation produced. */}
			<ManualEntriesFlag entries={balance.manual} label="Un solde a été saisi à la main" />
		</div>
	);
};

export default styled(FrenchLeaveCounters)`
	border: 1px solid ${colors.greyLight};
	border-radius: 6px;
	padding: 12px 15px;
	margin-bottom: 15px;
	/* The dashboard card centres everything it holds; figures read as a column, not a banner. */
	text-align: left;

	header {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 10px;
		flex-wrap: wrap;
		margin-bottom: 10px;

		h4 {
			margin: 0;
			color: ${colors.green};
		}

		.unit {
			font-size: 12px;
			color: ${colors.grey};
			cursor: help;
			border-bottom: 1px dotted ${colors.grey};
			white-space: nowrap;
		}
	}

	.period {
		padding: 6px 0;

		& + .period {
			border-top: 1px solid ${colors.greyLight};
		}

		.period-head {
			display: flex;
			align-items: baseline;
			gap: 8px;
			flex-wrap: wrap;

			.name {
				font-weight: bold;
			}

			.range {
				color: ${colors.grey};
				font-size: 11px;
			}

			.solde {
				margin-left: auto;
				font-weight: bold;

				small {
					font-weight: normal;
					font-size: 11px;
					color: ${colors.grey};
				}
			}
		}

		.figures {
			display: flex;
			gap: 12px;
			flex-wrap: wrap;
			margin-top: 2px;
			font-size: 12px;
			color: ${colors.grey};

			b {
				color: ${colors.blue};
			}
		}

		.taken-from {
			margin: 2px 0 0;
			font-size: 11px;
			color: ${colors.grey};
			cursor: help;
		}
	}

	.total {
		margin: 8px 0 0;
		padding-top: 8px;
		border-top: 1px solid ${colors.greyLight};
		font-size: 13px;

		.expired {
			color: #d97706;
		}

		.as-of {
			color: ${colors.grey};
			font-size: 11px;
		}
	}
`;
