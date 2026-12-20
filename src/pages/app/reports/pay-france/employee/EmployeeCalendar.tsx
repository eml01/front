import { Card, Tooltip } from 'antd';
import moment from 'moment';
import React, { useMemo } from 'react';
import styled from 'styled-components';
import { DayType, IDailyDetail, IPeriod } from '../types';

interface Props {
	className?: string;
	dailyDetails: IDailyDetail[];
	formatHours: (decimal: number | null | undefined) => string;
	period?: IPeriod | null;
}

const DAY_LABELS = ['LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM'];

interface DayStyle {
	bg: string;
	border: string;
}

const DAY_STYLES: Record<string, DayStyle> = {
	worked: { bg: '#dcfce7', border: '#86efac' },
	absence_paid: { bg: '#fef3c7', border: '#fde68a' },
	absence_unpaid: { bg: '#fee2e2', border: '#fca5a5' },
	holiday: { bg: '#dbeafe', border: '#93c5fd' },
	rest: { bg: '#f9fafb', border: '#e5e7eb' },
};

const LEGEND_ITEMS = [
	{ key: 'worked', label: 'Travaillé', bg: '#dcfce7', border: '#86efac' },
	{ key: 'absence_paid', label: 'Absence payée', bg: '#fef3c7', border: '#fde68a' },
	{ key: 'absence_unpaid', label: 'Non rémunérée', bg: '#fee2e2', border: '#fca5a5' },
	{ key: 'holiday', label: 'J. férié', bg: '#dbeafe', border: '#93c5fd' },
	{ key: 'rest', label: 'Repos', bg: '#f9fafb', border: '#e5e7eb' },
];

const getDayStyleKey = (detail: IDailyDetail): string => {
	if (detail.day_type === 'holiday' || detail.is_holiday) return 'holiday';
	if (detail.day_type === 'rest') return 'rest';
	if (detail.day_type === 'absence') {
		const isPaid = detail.absence_type?.category === 'paid' || detail.absence_type?.category === 'compensated';
		return isPaid ? 'absence_paid' : 'absence_unpaid';
	}
	return 'worked';
};

const getDayLabel = (detail: IDailyDetail): string | null => {
	if (detail.day_type === 'holiday' || detail.is_holiday) return 'Férié';
	if (detail.day_type === 'rest') return 'Repos';
	if (detail.day_type === 'absence' && detail.absence_type) {
		return detail.absence_type.dayoff?.shortcode || detail.absence_type.dayoff?.name || null;
	}
	return null;
};

const EmployeeCalendar: React.FC<Props> = ({ className, dailyDetails, formatHours, period }) => {
	const periodMonth = useMemo(() => {
		if (period) {
			const m = moment(period.start_date);
			return m.format('MMMM YYYY');
		}
		if (dailyDetails.length > 0) {
			const m = moment(dailyDetails[0].date);
			return m.format('MMMM YYYY');
		}
		return '';
	}, [period, dailyDetails]);

	const periodRange = useMemo(() => {
		if (!period) return null;
		return {
			start: moment(period.effective_start ?? period.start_date),
			end: moment(period.effective_end ?? period.end_date),
		};
	}, [period]);

	const weeks = useMemo(() => {
		if (!dailyDetails || dailyDetails.length === 0) return [];

		const sorted = [...dailyDetails].sort((a, b) => moment(a.date).unix() - moment(b.date).unix());
		const start = moment(sorted[0].date).startOf('isoWeek');
		const end = moment(sorted[sorted.length - 1].date).endOf('isoWeek');

		const detailMap = new Map<string, IDailyDetail>();
		sorted.forEach((dd) => {
			detailMap.set(moment(dd.date).format('YYYY-MM-DD'), dd);
		});

		const result: (IDailyDetail | null)[][] = [];
		const current = start.clone();

		while (current.isSameOrBefore(end)) {
			const week: (IDailyDetail | null)[] = [];
			for (let i = 0; i < 7; i++) {
				const key = current.format('YYYY-MM-DD');
				week.push(detailMap.get(key) ?? null);
				current.add(1, 'day');
			}
			result.push(week);
		}

		return result;
	}, [dailyDetails]);

	const isOutsidePeriod = (date: string): boolean => {
		if (!periodRange) return false;
		const m = moment(date);
		return m.isBefore(periodRange.start, 'day') || m.isAfter(periodRange.end, 'day');
	};

	const renderTooltip = (detail: IDailyDetail) => (
		<div>
			<div><strong>{moment(detail.date).format('dddd DD MMMM')}</strong></div>
			<div>Type : {detail.day_type === 'worked' ? 'Travaillé' : detail.day_type === 'absence' ? 'Absence' : detail.day_type === 'holiday' ? 'Jour férié' : 'Repos'}</div>
			{detail.worked_hours > 0 && <div>Travaillé : {formatHours(detail.worked_hours)}</div>}
			{detail.absence_hours > 0 && (
				<div>Absence : {formatHours(detail.absence_hours)} {detail.absence_type?.dayoff?.name ? `(${detail.absence_type.dayoff.name})` : ''}</div>
			)}
			{detail.night_hours > 0 && <div>Nuit : {formatHours(detail.night_hours)}</div>}
			{detail.sunday_hours > 0 && <div>Dimanche : {formatHours(detail.sunday_hours)}</div>}
			{detail.is_holiday && <div>Jour férié</div>}
		</div>
	);

	const calendarTitle = `Calendrier - ${periodMonth.charAt(0).toUpperCase() + periodMonth.slice(1)}`;

	return (
		<div className={className}>
			<Card
				title={
					<div className="card-header">
						<span>{calendarTitle}</span>
						<div className="legend">
							{LEGEND_ITEMS.map((item) => (
								<span key={item.key} className="legend-item">
									<span
										className="legend-color"
										style={{ background: item.bg, border: `1px solid ${item.border}` }}
									/>
									{item.label}
								</span>
							))}
						</div>
					</div>
				}
				bodyStyle={{ padding: 16 }}
			>
				<div className="calendar-grid">
					<div className="calendar-header">
						{DAY_LABELS.map((label) => (
							<div key={label} className="calendar-header-cell">
								{label}
							</div>
						))}
					</div>
					{weeks.map((week, weekIdx) => (
						<div key={weekIdx} className="calendar-row">
							{week.map((detail, dayIdx) => {
								if (!detail) {
									return <div key={dayIdx} className="calendar-cell empty" />;
								}

								const styleKey = getDayStyleKey(detail);
								const style = DAY_STYLES[styleKey] ?? DAY_STYLES.worked;
								const label = getDayLabel(detail);
								const outside = isOutsidePeriod(detail.date);

								return (
									<Tooltip key={dayIdx} title={renderTooltip(detail)} placement="top">
										<div
											className={`calendar-cell ${outside ? 'outside' : ''}`}
											style={{
												background: style.bg,
												borderColor: style.border,
											}}
										>
											<span className="day-number">{moment(detail.date).date()}</span>
											{detail.day_type === 'worked' && detail.worked_hours > 0 && (
												<span className="day-hours">{formatHours(detail.worked_hours)}</span>
											)}
											{label && (
												<span className="day-label">{label}</span>
											)}
										</div>
									</Tooltip>
								);
							})}
						</div>
					))}
				</div>
			</Card>
		</div>
	);
};

export default styled(EmployeeCalendar)`
	.card-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
	}

	.legend {
		display: flex;
		gap: 12px;
		flex-wrap: wrap;

		.legend-item {
			display: flex;
			align-items: center;
			gap: 4px;
			font-size: 11px;
			font-weight: 400;
			color: #6b7280;
		}

		.legend-color {
			width: 12px;
			height: 12px;
			border-radius: 3px;
			display: inline-block;
			flex-shrink: 0;
		}
	}

	.calendar-grid {
		border-radius: 8px;
		overflow: hidden;
	}

	.calendar-header {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		margin-bottom: 4px;

		.calendar-header-cell {
			padding: 8px 4px;
			text-align: center;
			font-weight: 600;
			font-size: 11px;
			color: #9ca3af;
			text-transform: uppercase;
			letter-spacing: 0.05em;
		}
	}

	.calendar-row {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 4px;
		margin-bottom: 4px;
	}

	.calendar-cell {
		aspect-ratio: auto !important;
		min-height: 60px;
		border: 1.5px solid #e5e7eb;
		border-radius: 8px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		transition: opacity 0.2s, box-shadow 0.2s;
		padding: 6px 4px;

		&:hover {
			opacity: 0.85;
			box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
		}

		&.empty {
			background: transparent;
			border-color: transparent;
			cursor: default;

			&:hover {
				opacity: 1;
				box-shadow: none;
			}
		}

		&.outside {
			opacity: 0.4;
		}

		.day-number {
			font-size: 14px;
			font-weight: 700;
			color: #1f2937;
			line-height: 1.2;
		}

		.day-hours {
			font-size: 10px;
			color: #6b7280;
			margin-top: 1px;
			line-height: 1.2;
		}

		.day-label {
			font-size: 9px;
			color: #6b7280;
			margin-top: 1px;
			line-height: 1.2;
			text-align: center;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			max-width: 100%;
		}
	}
`;
