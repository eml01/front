import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import { Card, Col, Row, Spin, Statistic } from 'antd';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { fetchAbsences, fetchBonuses, fetchMeals, fetchWorkedHours } from '../api';
import HoursToggle from '../components/HoursToggle';
import { useHoursFormat } from '../hooks';
import { IAbsence, IBonus, IEmployeeMeal, IPeriod, IWorkedHour } from '../types';

interface Props {
	className?: string;
	period: IPeriod;
}

const SummaryTab: React.FC<Props> = ({ className, period }) => {
	const {
		state: { activeDepartmentId, activeSection },
	} = useContext(AppContext);

	const [workedHours, setWorkedHours] = useState<IWorkedHour[]>([]);
	const [absences, setAbsences] = useState<IAbsence[]>([]);
	const [bonuses, setBonuses] = useState<IBonus[]>([]);
	const [meals, setMeals] = useState<IEmployeeMeal[]>([]);
	const [loading, setLoading] = useState(true);
	const { isHHMM, setIsHHMM, formatHours } = useHoursFormat();

	useEffect(() => {
		if (!activeDepartmentId) return;
		setLoading(true);
		Promise.all([
			fetchWorkedHours(activeDepartmentId, period.id),
			fetchAbsences(activeDepartmentId, period.id),
			fetchBonuses(activeDepartmentId, period.id),
			fetchMeals(activeDepartmentId, period.id),
		])
			.then(([whRes, absRes, bonusRes, mealsRes]) => {
				setWorkedHours(whRes.data?.worked_hours ?? whRes.data?.data ?? []);
				setAbsences(absRes.data?.absences ?? absRes.data?.data ?? []);
				setBonuses(bonusRes.data?.bonuses ?? bonusRes.data?.data ?? []);
				setMeals(mealsRes.data?.meals ?? []);
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	}, [activeDepartmentId, activeSection, period.id]);

	const stats = useMemo(() => {
		const totalWorked = (workedHours ?? []).reduce((s, wh) => s + wh.worked_hours, 0);
		const totalNormal = (workedHours ?? []).reduce((s, wh) => s + wh.normal_hours, 0);
		const totalMissing = (workedHours ?? []).reduce((s, wh) => s + wh.missing_hours, 0);
		const totalHoliday = (workedHours ?? []).reduce((s, wh) => s + wh.holiday_hours, 0);
		const totalContract = (workedHours ?? []).reduce((s, wh) => s + wh.contract_hours, 0);

		// Overtime totals
		const overtimeTotals: Record<string, number> = {};
		(workedHours ?? []).forEach((wh) => {
			(wh.overtime_results ?? []).forEach((ot) => {
				let label: string;
				if (ot.slot_type === 'night') {
					label = `Nuit palier ${ot.slot_number}`;
				} else if (ot.slot_type === 'complementary') {
					label = `H.comp. palier ${ot.slot_number}`;
				} else {
					label = `H.sup. palier ${ot.slot_number}`;
				}
				overtimeTotals[label] = (overtimeTotals[label] ?? 0) + ot.hours;
			});
		});

		// Absence totals
		const absenceTotals: Record<string, number> = {};
		(absences ?? []).forEach((a) => {
			const name = a.absence_type?.dayoff?.name ?? `Type ${a.absence_type_id}`;
			absenceTotals[name] = (absenceTotals[name] ?? 0) + a.total_hours;
		});

		// Bonus total
		const totalBonuses = (bonuses ?? []).reduce((s, b) => s + b.amount * b.quantity, 0);

		// Meals total
		const totalMeals = (meals ?? []).reduce((s, m) => s + m.total_amount, 0);
		const totalMealsDue = (meals ?? []).reduce((s, m) => s + m.meals_due, 0);

		return {
			employeeCount: workedHours.length,
			totalContract,
			totalWorked,
			totalNormal,
			totalMissing,
			totalHoliday,
			overtimeTotals,
			absenceTotals,
			totalBonuses,
			totalMeals,
			totalMealsDue,
		};
	}, [workedHours, absences, bonuses, meals]);

	return (
		<div className={className}>
			<div className="summary-header">
				<h3>Récapitulatif</h3>
				<HoursToggle isHHMM={isHHMM} onChange={setIsHHMM} />
			</div>

			<Spin spinning={loading}>
				<Row gutter={[16, 16]}>
					<Col xs={24} sm={8}>
						<Card size="small" title="Employés">
							<Statistic value={stats.employeeCount} suffix="salariés" />
						</Card>
					</Col>
					<Col xs={24} sm={8}>
						<Card size="small" title="Heures contrat">
							<Statistic value={formatHours(stats.totalContract)} />
						</Card>
					</Col>
					<Col xs={24} sm={8}>
						<Card size="small" title="Heures travaillées">
							<Statistic value={formatHours(stats.totalWorked)} />
						</Card>
					</Col>
				</Row>

				<Row gutter={[16, 16]} style={{ marginTop: 16 }}>
					<Col xs={24} sm={8}>
						<Card size="small" title="Heures normales">
							<Statistic value={formatHours(stats.totalNormal)} />
						</Card>
					</Col>
					<Col xs={24} sm={8}>
						<Card size="small" title="Heures manquantes">
							<Statistic value={formatHours(stats.totalMissing)} />
						</Card>
					</Col>
					<Col xs={24} sm={8}>
						<Card size="small" title="Heures fériées">
							<Statistic value={formatHours(stats.totalHoliday)} />
						</Card>
					</Col>
				</Row>

				{Object.keys(stats.overtimeTotals).length > 0 && (
					<Card size="small" title="Heures supplémentaires" style={{ marginTop: 16 }}>
						<Row gutter={[16, 8]}>
							{Object.entries(stats.overtimeTotals).map(([label, hours]) => (
								<Col key={label} xs={12} sm={6}>
									<Statistic title={label} value={formatHours(hours)} />
								</Col>
							))}
						</Row>
					</Card>
				)}

				{Object.keys(stats.absenceTotals).length > 0 && (
					<Card size="small" title="Absences" style={{ marginTop: 16 }}>
						<Row gutter={[16, 8]}>
							{Object.entries(stats.absenceTotals).map(([name, hours]) => (
								<Col key={name} xs={12} sm={6}>
									<Statistic title={name} value={formatHours(hours)} />
								</Col>
							))}
						</Row>
					</Card>
				)}

				<Card size="small" title="Primes" style={{ marginTop: 16 }}>
					<Statistic value={stats.totalBonuses.toFixed(2)} suffix="€" />
				</Card>

				{stats.totalMealsDue > 0 && (
					<Card size="small" title="Indemnités Repas" style={{ marginTop: 16 }}>
						<Row gutter={[16, 8]}>
							<Col xs={12} sm={8}>
								<Statistic title="Repas dus" value={stats.totalMealsDue} />
							</Col>
							<Col xs={12} sm={8}>
								<Statistic title="Montant total" value={stats.totalMeals.toFixed(2)} suffix="€" />
							</Col>
						</Row>
					</Card>
				)}
			</Spin>
		</div>
	);
};

export default styled(SummaryTab)`
	.summary-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 16px;

		h3 {
			margin: 0;
		}
	}
`;
