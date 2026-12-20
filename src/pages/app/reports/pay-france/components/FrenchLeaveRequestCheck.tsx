import AppContext from '@/pages/app/context';
import { isCountry } from '@/utils';
import { Alert } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { fetchLeaveRequestPreview } from '../api';
import { payrollNumber } from '../format';
import { IFrenchLeaveRequestPreview } from '../types';

interface Props {
	recordId?: string | number;
	dayoffTypeId?: string | number;
	/** Y-m-d, the first and last day asked for. */
	start?: string;
	end?: string;
	fullDay?: boolean;
}

const UNITS: Record<string, string> = { ouvrables: 'jours ouvrables', ouvres: 'jours ouvrés' };

/**
 * What a pending congé payé would cost, in days, put in front of the manager who decides.
 *
 * The leave counter of the HR profile holds an allotment in the establishment's own unit,
 * hours on most of them. On an establishment tracking its congés payés that allotment is not
 * the acquired rights: L3141-3 counts those in jours, the payroll ledger holds them, and a
 * manager reading the allotment grants days that do not exist. The shortfall then surfaces
 * weeks later, when the report is prepared and the leave has already been taken.
 *
 * Nothing is refused here. The employer decides; this only makes the figure visible in time.
 *
 * Shown only where it is the truth: a French establishment that turned the tracking on, on a
 * request for an absence its own rules call a congé payé.
 */
const FrenchLeaveRequestCheck: React.FC<Props> = ({ recordId, dayoffTypeId, start, end, fullDay = true }) => {
	const {
		state: { activeDepartmentId, activeDepartment },
	} = useContext(AppContext);
	const [data, setData] = useState<IFrenchLeaveRequestPreview | null>(null);
	const french = Boolean(activeDepartment && isCountry(activeDepartment, ['FR']));

	useEffect(() => {
		setData(null);
		if (!french || !activeDepartmentId || !recordId || !dayoffTypeId || !start || !end) {
			return;
		}
		fetchLeaveRequestPreview(activeDepartmentId, recordId, {
			dayoff_type_id: dayoffTypeId,
			start,
			end,
			full_day: fullDay,
		})
			.then(({ data: answer }) => setData(answer))
			// The manager must keep being able to decide whatever the payroll module answers.
			.catch(() => setData(null));
	}, [french, activeDepartmentId, recordId, dayoffTypeId, start, end, fullDay]);

	if (!french || !data?.tracked || !data.applies) return null;

	const unit = UNITS[data.unit ?? ''] ?? data.unit;
	const short = (data.shortfall ?? 0) > 0;

	return (
		<Alert
			type={short ? 'error' : 'info'}
			showIcon
			style={{ marginBottom: 10 }}
			message="Congés payés (paie France)"
			description={
				<div>
					<div>
						Cette demande consomme <strong>{payrollNumber(data.days)}</strong> {unit}. Droits disponibles au{' '}
						{moment(data.as_of).format('DD/MM/YYYY')} : <strong>{payrollNumber(data.available)}</strong>, il en
						restera <strong>{payrollNumber(data.remaining)}</strong>.
					</div>
					{short && (
						<div style={{ marginTop: 5 }}>
							Il manque <strong>{payrollNumber(data.shortfall)}</strong> {unit}. Accordée telle quelle, cette
							absence ne pourra pas être justifiée à la préparation de la paie.
						</div>
					)}
					{!data.resumption && (
						<div style={{ marginTop: 5 }}>
							Aucune reprise du travail n’est encore validée après ces dates. Le décompte ne couvre donc que les
							jours demandés et augmentera si le salarié revient plus tard.
						</div>
					)}
				</div>
			}
		/>
	);
};

export default FrenchLeaveRequestCheck;
