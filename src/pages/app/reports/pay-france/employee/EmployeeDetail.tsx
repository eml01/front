import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Alert, Spin } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { fetchAbsences, fetchBonuses, fetchDailyDetails, fetchPeriod, fetchWorkedHourDetail } from '../api';
import HoursToggle from '../components/HoursToggle';
import { useHoursFormat } from '../hooks';
import { getEmployeeName, IAbsence, IBonus, IDailyDetail, IPeriod, IWorkedHour } from '../types';
import EmployeeCalendar from './EmployeeCalendar';
import EmployeeSidebar from './EmployeeSidebar';

interface Props {
	className?: string;
}

const EmployeeDetail: React.FC<Props> = ({ className }) => {
	const history = useHistory();
	const { id, eid } = useParams<{ id: string; eid: string }>();
	const {
		state: { activeDepartmentId },
	} = useContext(AppContext);

	const [workedHour, setWorkedHour] = useState<IWorkedHour | null>(null);
	const [dailyDetails, setDailyDetails] = useState<IDailyDetail[]>([]);
	const [period, setPeriod] = useState<IPeriod | null>(null);
	const [absences, setAbsences] = useState<IAbsence[]>([]);
	const [bonuses, setBonuses] = useState<IBonus[]>([]);
	const [loading, setLoading] = useState(true);
	const { isHHMM, setIsHHMM, formatHours } = useHoursFormat();

	useEffect(() => {
		if (!activeDepartmentId || !id || !eid) return;
		setLoading(true);
		Promise.all([
			fetchWorkedHourDetail(activeDepartmentId, Number(id), Number(eid)),
			fetchDailyDetails(activeDepartmentId, Number(id), Number(eid)),
			fetchPeriod(activeDepartmentId, Number(id)),
			fetchAbsences(activeDepartmentId, Number(id)),
			fetchBonuses(activeDepartmentId, Number(id)),
		])
			.then(([whRes, ddRes, periodRes, absRes, bonusRes]) => {
				setWorkedHour(whRes.data?.worked_hour ?? whRes.data);
				setDailyDetails(ddRes.data?.daily_details ?? ddRes.data?.data ?? []);
				setPeriod(periodRes.data?.period ?? periodRes.data);
				const allAbsences: IAbsence[] = absRes.data?.absences ?? absRes.data?.data ?? [];
				setAbsences(allAbsences.filter((a) => a.employee_id === Number(eid)));
				const allBonuses: IBonus[] = bonusRes.data?.bonuses ?? bonusRes.data?.data ?? [];
				setBonuses(allBonuses.filter((b) => b.employee_id === Number(eid)));
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	}, [activeDepartmentId, id, eid]);

	const employee = workedHour?.employee;
	const { firstname, lastname, fullName } = getEmployeeName(employee);
	const employeeName = employee ? fullName : `Employé #${eid}`;

	const initials = employee
		? `${(firstname[0] ?? '').toUpperCase()}${(lastname[0] ?? '').toUpperCase()}` || '?'
		: '#';

	const periodMonth = useMemo(() => {
		if (!period) return '';
		const m = moment(period.start_date);
		return `${m.format('MMMM')} ${m.format('YYYY')}`;
	}, [period]);

	const contractLabel = useMemo(() => {
		if (!workedHour) return '';
		const parts: string[] = [];
		if (workedHour.contract_hours != null) {
			const weekly = workedHour.contract_hours;
			parts.push(`Contrat : ${formatHours(weekly)}/semaine`);
		}
		return parts.join(' / ');
	}, [workedHour, formatHours]);

	const subtitle = useMemo(() => {
		const parts: string[] = [];
		if (contractLabel) parts.push(contractLabel);
		if (periodMonth) parts.push(periodMonth);
		return parts.join(' / ');
	}, [contractLabel, periodMonth]);

	const alertMessage = useMemo(() => {
		if (!workedHour || !dailyDetails.length) return null;
		const allAbsence = dailyDetails.every(
			(d) => d.day_type === 'absence' || d.day_type === 'rest' || d.day_type === 'holiday',
		);
		if (allAbsence && workedHour.worked_hours === 0) {
			return 'Cet employé est en congé payé sur tout le mois';
		}
		if (workedHour.is_partial_month) {
			return `Mois partiel — l'employé n'est pas présent sur toute la période`;
		}
		return null;
	}, [workedHour, dailyDetails]);

	return (
		<div className={className}>
			<div className="back-link" onClick={() => history.goBack()}>
				&larr; Retour au rapport
			</div>

			<div className="employee-header">
				<div className="employee-header-left">
					<div className="avatar">{initials}</div>
					<div className="employee-info">
						<h1>{employeeName}</h1>
						{subtitle && <p className="subtitle">{subtitle}</p>}
					</div>
				</div>
				<HoursToggle isHHMM={isHHMM} onChange={setIsHHMM} />
			</div>

			{alertMessage && (
				<Alert
					message={alertMessage}
					type="warning"
					showIcon
					style={{ marginBottom: 20, backgroundColor: '#fffbeb', borderColor: '#fde68a' }}
				/>
			)}

			<Spin spinning={loading}>
				<div className="employee-layout">
					<div className="employee-calendar">
						<EmployeeCalendar
							dailyDetails={dailyDetails}
							formatHours={formatHours}
							period={period}
						/>
					</div>
					<div className="employee-sidebar">
						{workedHour && (
							<EmployeeSidebar
								workedHour={workedHour}
								formatHours={formatHours}
								absences={absences}
								bonuses={bonuses}
							/>
						)}
					</div>
				</div>
			</Spin>
		</div>
	);
};

export default styled(EmployeeDetail)`
	padding: 20px;

	.back-link {
		display: inline-block;
		color: #6b7280;
		font-size: 14px;
		cursor: pointer;
		margin-bottom: 16px;
		transition: color 0.2s;

		&:hover {
			color: #3b82f6;
		}
	}

	.employee-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 24px;

		.employee-header-left {
			display: flex;
			align-items: center;
			gap: 16px;

			.avatar {
				width: 40px;
				height: 40px;
				border-radius: 50%;
				background: ${colors.blue};
				color: #fff;
				display: flex;
				align-items: center;
				justify-content: center;
				font-weight: 600;
				font-size: 14px;
				flex-shrink: 0;
			}

			.employee-info {
				h1 {
					margin: 0;
					font-size: 22px;
					font-weight: 700;
					line-height: 1.2;
					color: ${colors.blue};
				}

				.subtitle {
					margin: 2px 0 0;
					font-size: 13px;
					color: #6b7280;
				}
			}
		}
	}

	.employee-layout {
		display: flex;
		gap: 24px;

		.employee-calendar {
			flex: 1;
			min-width: 0;
		}

		.employee-sidebar {
			width: 340px;
			flex-shrink: 0;
		}

		@media (max-width: 768px) {
			flex-direction: column;

			.employee-sidebar {
				width: 100%;
			}
		}
	}
`;
