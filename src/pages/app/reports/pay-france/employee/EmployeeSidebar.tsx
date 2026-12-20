import colors from '@/styles/colors';
import { Card, Divider } from 'antd';
import React from 'react';
import styled from 'styled-components';
import { IAbsence, IBonus, IWorkedHour } from '../types';

interface Props {
	className?: string;
	workedHour: IWorkedHour;
	formatHours: (decimal: number | null | undefined) => string;
	absences: IAbsence[];
	bonuses: IBonus[];
}

const EmployeeSidebar: React.FC<Props> = ({ className, workedHour, formatHours, absences, bonuses }) => {
	const overtimeResults = workedHour.overtime_results ?? [];
	const overtimeTiers = overtimeResults.filter((ot) => ot.slot_type === 'overtime' || !ot.slot_type);
	const complementaryTiers = overtimeResults.filter((ot) => ot.slot_type === 'complementary');
	const nightTiers = overtimeResults.filter((ot) => ot.slot_type === 'night');

	const formatValue = (value: number | null | undefined): string => {
		if (value == null || value === 0) return '0h00';
		return formatHours(value);
	};

	const formatOrDash = (value: number | null | undefined): string => {
		if (value == null || value === 0) return '-';
		return formatHours(value);
	};

	return (
		<div className={className}>
			{/* Heures card */}
			<Card size="small" title="Heures">
				<div className="stat-row">
					<span className="stat-label">Contrat théorique</span>
					<span className="stat-value">{formatValue(workedHour.contract_hours)}</span>
				</div>
				<div className="stat-row">
					<span className="stat-label">Heures travaillées</span>
					<span className={`stat-value ${workedHour.worked_hours > 0 ? 'green' : ''}`}>
						{formatValue(workedHour.worked_hours)}
					</span>
				</div>
				<div className="stat-row">
					<span className="stat-label">Heures normales</span>
					<span className="stat-value">{formatValue(workedHour.normal_hours)}</span>
				</div>
				<div className="stat-row">
					<span className="stat-label">Heures manquantes</span>
					<span className="stat-value">{formatOrDash(workedHour.missing_hours)}</span>
				</div>

				{overtimeTiers.length > 0 && (
					<>
						<Divider style={{ margin: '10px 0' }} />
						{overtimeTiers.map((ot) => (
							<div key={`ot-${ot.slot_number}`} className="stat-row">
								<span className="stat-label">
									Heures sup. palier {ot.slot_number}
								</span>
								<span className="stat-value">{formatOrDash(ot.hours)}</span>
							</div>
						))}
					</>
				)}

				{complementaryTiers.length > 0 && (
					<>
						<Divider style={{ margin: '10px 0' }} />
						{complementaryTiers.map((ot) => (
							<div key={`comp-${ot.slot_number}`} className="stat-row">
								<span className="stat-label">
									H. complémentaires palier {ot.slot_number}
								</span>
								<span className="stat-value">{formatOrDash(ot.hours)}</span>
							</div>
						))}
					</>
				)}

				{nightTiers.length > 0 && (
					<>
						<Divider style={{ margin: '10px 0' }} />
						{nightTiers.map((ot) => (
							<div key={`night-${ot.slot_number}`} className="stat-row">
								<span className="stat-label">
									Heures nuit palier {ot.slot_number}
								</span>
								<span className="stat-value">{formatOrDash(ot.hours)}</span>
							</div>
						))}
					</>
				)}
			</Card>

			{/* Absences card */}
			<Card size="small" title="Absences" style={{ marginTop: 16 }}>
				{absences.length > 0 ? (
					absences.map((absence) => {
						const typeName = absence.absence_type?.dayoff?.name ?? `Type #${absence.absence_type_id}`;
						const unit = absence.absence_type?.unit;
						let displayValue: string;
						if (unit === 'days') {
							displayValue = absence.total_days > 0
								? `${absence.total_days} jour${absence.total_days > 1 ? 's' : ''}`
								: '-';
						} else {
							displayValue = absence.total_hours > 0
								? formatHours(absence.total_hours)
								: '-';
						}
						return (
							<div key={absence.id} className="stat-row">
								<span className="stat-label">{typeName}</span>
								<span className={`stat-value ${displayValue === '-' ? 'dash' : ''}`}>
									{displayValue}
								</span>
							</div>
						);
					})
				) : (
					<div className="empty-message">Aucune absence</div>
				)}
			</Card>

			{/* Primes card */}
			<Card size="small" title="Primes" style={{ marginTop: 16 }}>
				{bonuses.length > 0 ? (
					bonuses.map((bonus) => {
						const name = bonus.template?.name ?? `Prime #${bonus.bonus_template_id}`;
						const amount = bonus.amount != null
							? `${bonus.amount.toFixed(2)} \u20ac`
							: '-';
						return (
							<div key={bonus.id} className="stat-row">
								<span className="stat-label">{name}</span>
								<span className="stat-value">{amount}</span>
							</div>
						);
					})
				) : (
					<div className="empty-message">Aucune prime attribuée</div>
				)}
			</Card>
		</div>
	);
};

export default styled(EmployeeSidebar)`
	.stat-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 5px 0;

		.stat-label {
			color: #6b7280;
			font-size: 13px;
		}

		.stat-value {
			font-weight: 600;
			font-size: 13px;
			text-align: right;
			color: #1f2937;

			&.green {
				color: ${colors.green};
			}

			&.dash {
				color: #d1d5db;
				font-weight: 400;
			}
		}
	}

	.empty-message {
		text-align: center;
		color: #9ca3af;
		font-size: 13px;
		padding: 12px 0;
	}
`;
