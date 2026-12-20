import EmployeeComment from '../components/EmployeeComment';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Button, Checkbox, Popover, Spin, Tooltip } from 'antd';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import { fetchConfig } from '../api';
import EmployeeSearchBar from '../components/EmployeeSearchBar';
import HoursToggle from '../components/HoursToggle';
import { useEmployeeFilter, useHoursFormat } from '../hooks';
import { getEmployeeName, IComplementarySlot, IPeriod, ISlot, IWorkedHour } from '../types';

interface Props {
	className?: string;
	period: IPeriod;
	refresh: () => void;
}

interface ColumnGroup {
	key: string;
	label: string;
	bgColor: string;
	bgColorLight: string;
	textColor: string;
	slotType: string;
	tiers: { key: string; label: string }[];
}

// Soft avatar colors based on initials
const AVATAR_COLORS = [
	{ bg: '#dbeafe', color: '#1e40af' },
	{ bg: '#fef3c7', color: '#92400e' },
	{ bg: '#dcfce7', color: '#166534' },
	{ bg: '#fce7f3', color: '#9d174d' },
	{ bg: '#e0e7ff', color: '#3730a3' },
	{ bg: '#ffedd5', color: '#9a3412' },
	{ bg: '#f3e8ff', color: '#6b21a8' },
	{ bg: '#ccfbf1', color: '#115e59' },
];

const getAvatarColor = (name: string) => {
	let hash = 0;
	for (let i = 0; i < name.length; i++) {
		hash = name.charCodeAt(i) + ((hash << 5) - hash);
	}
	return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const WorkedHoursTab: React.FC<Props> = ({ className, period, refresh }) => {
	const history = useHistory();
	const { url } = useRouteMatch();
	const {
		state: { activeDepartmentId, activeSection },
	} = useContext(AppContext);

	const [workedHours, setWorkedHours] = useState<IWorkedHour[]>([]);
	const [overtimeSlots, setOvertimeSlots] = useState<ISlot[]>([]);
	const [complementarySlots, setComplementarySlots] = useState<IComplementarySlot[]>([]);
	const [nightSlots, setNightSlots] = useState<ISlot[]>([]);
	const [loading, setLoading] = useState(true);
	const [hiddenGroups, setHiddenGroups] = useState<Set<string>>(new Set());
	const { isHHMM, setIsHHMM, formatHours } = useHoursFormat();

	useEffect(() => {
		if (!activeDepartmentId) return;
		setWorkedHours(period.worked_hours ?? []);
		setLoading(true);
		fetchConfig(activeDepartmentId)
			.then((configRes) => {
				setOvertimeSlots(configRes.data?.overtime_slots ?? []);
				setComplementarySlots(configRes.data?.complementary_slots ?? []);
				setNightSlots(configRes.data?.night_slots ?? []);
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	}, [activeDepartmentId, activeSection, period]);

	const { searchTerm, setSearchTerm, filteredItems } = useEmployeeFilter(workedHours);

	// Build grouped columns from overtime_slots and night_slots,
	// only including tiers that have at least one row with hours > 0.
	const columnGroups: ColumnGroup[] = useMemo(() => {
		const groups: ColumnGroup[] = [];
		const whList = workedHours ?? [];

		// Helper: check if any employee has hours > 0 for a given slot key
		const tierHasData = (slotType: string, slotNumber: number): boolean =>
			whList.some((wh) =>
				(wh.overtime_results ?? []).some(
					(ot) => ot.slot_type === slotType && ot.slot_number === slotNumber && ot.hours > 0,
				),
			);

		if (overtimeSlots.length > 0) {
			const tiers = overtimeSlots
				.filter((s) => tierHasData('overtime', s.slot_number))
				.map((s) => ({
					key: `slot_overtime_${s.slot_number}`,
					label: `${s.rate_percent}%`,
				}));

			if (tiers.length > 0) {
				groups.push({
					key: 'overtime',
					label: 'Heures supp.',
					bgColor: '#fff7ed',
					bgColorLight: '#fffbf5',
					textColor: '#c2410c',
					slotType: 'overtime',
					tiers,
				});
			}
		}

		if (complementarySlots.length > 0) {
			const tiers = complementarySlots
				.filter((s) => tierHasData('complementary', s.slot_number))
				.map((s) => ({
					key: `slot_complementary_${s.slot_number}`,
					label: `${s.rate_percent}%`,
				}));

			if (tiers.length > 0) {
				groups.push({
					key: 'complementary',
					label: 'H. complémentaires',
					bgColor: '#ecfdf5',
					bgColorLight: '#f0fdf4',
					textColor: '#047857',
					slotType: 'complementary',
					tiers,
				});
			}
		}

		const calculatedNightSlots = new Map<number, ISlot>();
        whList.forEach((wh) => (wh.night_breakdown ?? []).forEach((slot) => {
            if (slot.hours > 0) calculatedNightSlots.set(slot.slot_number, slot);
        }));
        const displayedNightSlots = calculatedNightSlots.size > 0 ? Array.from(calculatedNightSlots.values()) : nightSlots.filter((s) => tierHasData('night', s.slot_number));
        if (displayedNightSlots.length > 0) {
            const tiers = displayedNightSlots
				.map((s) => ({
					key: `slot_night_${s.slot_number}`,
                    label: `${s.range_start}–${s.range_end} · ${s.rate_percent}%`,
				}));

			if (tiers.length > 0) {
				groups.push({
					key: 'night',
					label: 'Nuit',
					bgColor: '#ede9fe',
					bgColorLight: '#f5f3ff',
					textColor: '#6d28d9',
					slotType: 'night',
					tiers,
				});
			}
		}

		return groups;
	}, [overtimeSlots, complementarySlots, nightSlots, workedHours]);

	const toggleGroup = (key: string) => {
		setHiddenGroups((prev) => {
			const next = new Set(prev);
			if (next.has(key)) {
				next.delete(key);
			} else {
				next.add(key);
			}
			return next;
		});
	};

	const visibleColumnGroups = useMemo(
		() => columnGroups.filter((g) => !hiddenGroups.has(g.key)),
		[columnGroups, hiddenGroups],
	);

	// Transform data to flat rows
	const rows = useMemo(
		() =>
			(filteredItems ?? []).map((wh) => {
				const { firstname, lastname, fullName, category } = getEmployeeName(wh.employee, period.start_date, period.end_date);
				// Sum night hours from daily details (independent of rate tiers)
				const nightHoursTotal = (wh.daily_details ?? []).reduce(
					(sum, dd) => sum + (dd.night_hours ?? 0),
					0,
				);
				// Sunday hours come from the calculator (flat premium on the whole day)
				const sundayHoursTotal = (wh.daily_details ?? []).reduce(
					(sum, dd) => sum + (dd.sunday_hours ?? 0),
					0,
				);
				const row: Record<string, any> = {
					employee_id: wh.employee_id,
                    comment: wh.comment,
					employee_firstname: firstname,
					employee_lastname: lastname,
					employee_name: fullName,
					employee_category: category,
					contract_hours: wh.contract_hours,
					worked_hours: wh.worked_hours,
					normal_hours: wh.normal_hours,
					missing_hours: wh.missing_hours,
					holiday_hours: wh.holiday_hours,
					night_hours: nightHoursTotal,
					sunday_hours: sundayHoursTotal,
				};

				(wh.overtime_results ?? []).forEach((ot) => {
					row[`slot_${ot.slot_type}_${ot.slot_number}`] = ot.hours;
				});

				(wh.night_breakdown ?? []).forEach((slot) => {
                    row[`slot_night_${slot.slot_number}`] = slot.hours;
                });
                return row;
			}),
		[filteredItems],
	);

	// Totals row
	const totals = useMemo(() => {
		const t: Record<string, number> = {
			contract_hours: 0,
			worked_hours: 0,
			normal_hours: 0,
			missing_hours: 0,
			holiday_hours: 0,
			night_hours: 0,
			sunday_hours: 0,
		};

		const fixedKeys = Object.keys(t);
		rows.forEach((row) => {
			fixedKeys.forEach((k) => {
				t[k] += row[k] ?? 0;
			});
			visibleColumnGroups.forEach((g) =>
				g.tiers.forEach((tier) => {
					if (!t[tier.key]) t[tier.key] = 0;
					t[tier.key] += row[tier.key] ?? 0;
				}),
			);
		});

		return t;
	}, [rows, visibleColumnGroups]);

	const fixedCols = [
		{ key: 'employee_name', label: 'Employé' },
		{ key: 'contract_hours', label: 'Contrat' },
		{ key: 'worked_hours', label: 'Travaillées' },
		{ key: 'normal_hours', label: 'Normales' },
		{ key: 'missing_hours', label: 'Manquantes' },
	];

	const parentUrl = url
		.replace(/\/hours$/, '')
		.replace(/\/absences$/, '')
		.replace(/\/bonuses$/, '')
		.replace(/\/summary$/, '');

	const getInitials = (firstname: string, lastname: string): string => {
		const f = firstname ? firstname.charAt(0).toUpperCase() : '';
		const l = lastname ? lastname.charAt(0).toUpperCase() : '';
		return `${f}${l}` || '?';
	};

	// Format cell value with color logic
	const renderHourCell = (value: number | null | undefined, colorKey?: string) => {
		if (value == null || value === 0) {
			// Special case: worked_hours = 0 should be shown in red
			if (colorKey === 'worked' && value === 0) {
				return <span className="val-red">{formatHours(0)}</span>;
			}
			return <span className="zero-value">-</span>;
		}
		let cellClass = '';
		if (colorKey === 'missing' && value > 0) cellClass = 'val-red';
		return <span className={cellClass}>{formatHours(value)}</span>;
	};

	// Split groups: overtime+complementary before J.FERIES, night after
	const groupsBefore = visibleColumnGroups.filter((g) => g.slotType !== 'night');
	const groupsAfter = visibleColumnGroups.filter((g) => g.slotType === 'night');
	const hasGroups = visibleColumnGroups.length > 0;
	const totalDynamicCols = visibleColumnGroups.reduce((sum, g) => sum + g.tiers.length, 0);

	// Show H. Nuit column if any employee has night hours from daily details
	const hasNightHours = !columnGroups.some((g) => g.slotType === 'night') && rows.some((r) => (r.night_hours ?? 0) > 0);
	// Same for Sunday hours, which only exist once a Sunday premium is configured
	const hasSundayHours = rows.some((r) => (r.sunday_hours ?? 0) > 0);

	const columnsPopover = (
		<div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
			{columnGroups.map((g) => (
				<Checkbox
					key={g.key}
					checked={!hiddenGroups.has(g.key)}
					onChange={() => toggleGroup(g.key)}
				>
					{g.label}
				</Checkbox>
			))}
		</div>
	);

	return (
		<div className={className}>
			<div className="tab-toolbar">
				<EmployeeSearchBar value={searchTerm} onChange={setSearchTerm} />
				<HoursToggle isHHMM={isHHMM} onChange={setIsHHMM} />
				<div className="toolbar-spacer" />
				{columnGroups.length > 0 && (
					<Popover content={columnsPopover} trigger="click" placement="bottomRight">
						<Button>Colonnes</Button>
					</Popover>
				)}
			</div>

			<Spin spinning={loading}>
				<div className="table-wrapper">
					<table className="hours-table">
						<thead>
							<tr className="header-row-1">
								{fixedCols.map((col) => (
									<th key={col.key} rowSpan={hasGroups ? 2 : 1} className="th-fixed">
										{col.label}
									</th>
								))}
								{groupsBefore.map((group) => (
									<th
										key={group.key}
										colSpan={group.tiers.length}
										className="th-group"
										style={{ color: group.textColor }}
									>
										{group.label}
									</th>
								))}
								<th rowSpan={hasGroups ? 2 : 1} className="th-fixed">
									J. fériés
								</th>
								{hasNightHours && (
									<th rowSpan={hasGroups ? 2 : 1} className="th-fixed">
										H. Nuit
									</th>
								)}
								{hasSundayHours && (
									<th rowSpan={hasGroups ? 2 : 1} className="th-fixed">
										H. Dimanche
									</th>
								)}
								{groupsAfter.map((group) => (
									<th
										key={group.key}
										colSpan={group.tiers.length}
										className="th-group"
										style={{ color: group.textColor }}
									>
										{group.label}
									</th>
								))}
							</tr>

							{hasGroups && (
								<tr className="header-row-2">
									{groupsBefore.map((group) =>
										group.tiers.map((tier) => (
											<th
												key={tier.key}
												className="th-tier"
												style={{ backgroundColor: group.bgColorLight }}
											>
												{tier.label}
											</th>
										)),
									)}
									{groupsAfter.map((group) =>
										group.tiers.map((tier) => (
											<th
												key={tier.key}
												className="th-tier"
												style={{ backgroundColor: group.bgColorLight }}
											>
												{tier.label}
											</th>
										)),
									)}
								</tr>
							)}
						</thead>

						<tbody>
							{rows.map((row) => {
								const avatarColor = getAvatarColor(row.employee_name);
								return (
									<tr
										key={row.employee_id}
										className="data-row"
										onClick={() => history.push(`${parentUrl}/employee/${row.employee_id}`)}
									>
                                        <td className="td-employee">
											<div className="employee-cell">
												<Tooltip title="Voir le profil">
													<a
														className="profile-link"
														href={`/app/team/collaborators/${row.employee_id}/dashboard`}
														onClick={(e) => e.stopPropagation()}
													>
														<i className="icon-eye" />
													</a>
												</Tooltip>
												<div
													className="avatar"
													style={{ background: avatarColor.bg, color: avatarColor.color }}
												>
													{getInitials(row.employee_firstname, row.employee_lastname)}
												</div>
												<div className="employee-info">
													<div className="employee-name-row">
														<span className="employee-link">{row.employee_name}</span>
														<EmployeeComment
															departmentId={activeDepartmentId!}
															periodId={period.id}
															employeeId={row.employee_id}
															comment={row.comment}
															disabled={period.status !== 'draft'}
															onSaved={refresh}
														/>
													</div>
													{row.employee_category && (
														<span className="employee-category">{row.employee_category}</span>
													)}
													{row.comment && <span className="employee-comment">{row.comment}</span>}
												</div>
											</div>
										</td>
										<td className="td-hours">{renderHourCell(row.contract_hours)}</td>
										<td className="td-hours">{renderHourCell(row.worked_hours, 'worked')}</td>
										<td className="td-hours">{renderHourCell(row.normal_hours)}</td>
										<td className="td-hours">{renderHourCell(row.missing_hours, 'missing')}</td>
										{groupsBefore.map((group) =>
											group.tiers.map((tier) => (
												<td
													key={tier.key}
													className="td-hours td-colored"
													style={{ backgroundColor: group.bgColorLight }}
												>
													{renderHourCell(row[tier.key])}
												</td>
											)),
										)}
										<td className="td-hours">{renderHourCell(row.holiday_hours)}</td>
										{hasNightHours && (
											<td className="td-hours">{renderHourCell(row.night_hours)}</td>
										)}
										{hasSundayHours && (
											<td className="td-hours">{renderHourCell(row.sunday_hours)}</td>
										)}
										{groupsAfter.map((group) =>
											group.tiers.map((tier) => (
												<td
													key={tier.key}
													className="td-hours td-colored"
													style={{ backgroundColor: group.bgColorLight }}
												>
													{renderHourCell(row[tier.key])}
												</td>
											)),
										)}
									</tr>
								);
							})}

							{rows.length === 0 && !loading && (
								<tr>
									<td colSpan={fixedCols.length + totalDynamicCols + 1 + (hasNightHours ? 1 : 0) + (hasSundayHours ? 1 : 0)} className="td-empty">
										Aucune donnée
									</td>
								</tr>
							)}
						</tbody>

						{rows.length > 0 && (
							<tfoot>
								<tr className="totals-row">
                                    <td className="td-total-label">Total ({rows.length})</td>
									<td className="td-hours td-total">{formatHours(totals.contract_hours)}</td>
									<td className="td-hours td-total">{formatHours(totals.worked_hours)}</td>
									<td className="td-hours td-total">{formatHours(totals.normal_hours)}</td>
									<td className="td-hours td-total">{formatHours(totals.missing_hours)}</td>
									{groupsBefore.map((group) =>
										group.tiers.map((tier) => (
											<td
												key={tier.key}
												className="td-hours td-total"
												style={{ backgroundColor: group.bgColorLight }}
											>
												{formatHours(totals[tier.key])}
											</td>
										)),
									)}
									<td className="td-hours td-total">{formatHours(totals.holiday_hours)}</td>
									{hasNightHours && (
										<td className="td-hours td-total">{formatHours(totals.night_hours)}</td>
									)}
									{hasSundayHours && (
										<td className="td-hours td-total">{formatHours(totals.sunday_hours)}</td>
									)}
									{groupsAfter.map((group) =>
										group.tiers.map((tier) => (
											<td
												key={tier.key}
												className="td-hours td-total"
												style={{ backgroundColor: group.bgColorLight }}
											>
												{formatHours(totals[tier.key])}
											</td>
										)),
									)}
								</tr>
							</tfoot>
						)}
					</table>
				</div>
			</Spin>
		</div>
	);
};

export default styled(WorkedHoursTab)`
	.tab-toolbar {
		display: flex;
		align-items: center;
		margin-bottom: 16px;
		flex-wrap: wrap;
		gap: 12px;

		.toolbar-spacer {
			flex: 1;
		}
	}

	.table-wrapper {
		overflow-x: auto;
		border: 1px solid #f0f0f0;
		border-radius: 6px;
	}

	.hours-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
		font-variant-numeric: tabular-nums;

		thead {
			.header-row-1 {
				th {
					padding: 12px 14px;
					text-align: center;
					font-weight: 600;
					font-size: 11px;
					color: #6b7280;
					text-transform: uppercase;
					letter-spacing: 0.5px;
					border-bottom: 1px solid #f0f0f0;
					white-space: nowrap;
				}

				.th-fixed {
					background: #fff;
					text-align: center;

					&:first-child {
						text-align: left;
						min-width: 220px;
					}
				}

				.th-group {
					font-weight: 700;
					font-size: 12px;
					letter-spacing: 0.3px;
					border-bottom: none;
				}
			}

			.header-row-2 {
				.th-tier {
					padding: 8px 14px;
					text-align: center;
					font-weight: 600;
					font-size: 11px;
					color: #6b7280;
					border-bottom: 2px solid #e5e7eb;
					white-space: nowrap;
				}
			}
		}

		tbody {
			.data-row {
				cursor: pointer;
				transition: background 0.15s;

				&:hover {
					background: #f9fafb;

					.td-colored {
						filter: brightness(0.97);
					}
				}

				&:not(:last-child) td {
					border-bottom: 1px solid #f5f5f5;
				}

				td {
					padding: 12px 14px;
				}

				.td-employee {
					.employee-cell {
						display: flex;
						align-items: center;
						gap: 10px;

						.avatar {
							width: 34px;
							height: 34px;
							border-radius: 50%;
							display: flex;
							align-items: center;
							justify-content: center;
							font-size: 12px;
							font-weight: 700;
							flex-shrink: 0;
						}

						.profile-link {
							display: flex;
							align-items: center;
							justify-content: center;
							width: 24px;
							height: 24px;
							border-radius: 4px;
							color: #9ca3af;
							font-size: 13px;
							transition: all 0.15s;
							flex-shrink: 0;

							&:hover {
								color: ${colors.blue};
								background: #f0f5ff;
							}
						}

						.employee-info {
							display: flex;
							flex-direction: column;
							min-width: 0;
						}

						.employee-name-row {
							display: flex;
							align-items: center;
							gap: 6px;
						}

						.comment-icon {
							border: none;
							background: none;
							padding: 0;
							cursor: pointer;
							line-height: 1;
							color: #c8ccd4;
							font-size: 12px;
							transition: color 0.15s;

							&:hover {
								color: ${colors.blue};
							}

							&.has-comment {
								color: #d97706;
							}
						}

						.employee-comment {
							margin-top: 3px;
							max-width: 260px;
							padding: 2px 6px;
							border-radius: 3px;
							background: #fef3c7;
							border-left: 2px solid #d97706;
							color: #713f12;
							font-size: 11px;
							line-height: 1.35;
							white-space: pre-wrap;
							overflow-wrap: anywhere;
						}

						.employee-link {
							font-weight: 500;
							font-size: 13px;
							color: #262626;
							white-space: nowrap;
						}

						.employee-category {
							font-size: 11px;
							color: #9ca3af;
							white-space: nowrap;
							line-height: 1.2;
						}
					}
				}

				.td-hours {
					text-align: center;
					white-space: nowrap;
					font-variant-numeric: tabular-nums;
					color: #374151;
				}
			}

			.td-empty {
				text-align: center;
				padding: 40px;
				color: #9ca3af;
			}
		}

		tfoot {
			.totals-row {
				background: #f9fafb;
				border-top: 2px solid #e5e7eb;

				td {
					padding: 12px 14px;
					font-weight: 700;
					font-size: 13px;
					color: #374151;
				}

				.td-total-label {
					text-align: left;
					color: ${colors.blue};
				}

				.td-total {
					text-align: center;
				}
			}
		}
	}

	.zero-value {
		color: #d1d5db;
	}

	.val-red {
		color: #dc2626;
		font-weight: 600;
	}
`;
