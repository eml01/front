import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import { Checkbox, Spin, Table, Tooltip } from 'antd';
import { ColumnGroupType, ColumnType } from 'antd/lib/table';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import { fetchAbsences, fetchAbsenceTypes } from '../api';
import EmployeeSearchBar from '../components/EmployeeSearchBar';
import HoursToggle from '../components/HoursToggle';
import { useEmployeeSearch, useHoursFormat } from '../hooks';
import { AbsenceCategory, getEmployeeName, IAbsence, IAbsenceType, IPeriod } from '../types';

interface Props {
	className?: string;
	period: IPeriod;
}

const CATEGORY_CONFIG: Record<AbsenceCategory, { label: string; bg: string; color: string; boldColor: string }> = {
	paid: {
		label: 'Absences payées',
		bg: '#dcfce7',
		color: '#15803d',
		boldColor: '#16a34a',
	},
	unpaid: {
		label: 'Non rémunérées',
		bg: '#fef3c7',
		color: '#92400e',
		boldColor: '#d97706',
	},
	compensated: {
		label: 'Indemnisées',
		bg: '#ede9fe',
		color: '#6d28d9',
		boldColor: '#7c3aed',
	},
};

const CATEGORY_ORDER: AbsenceCategory[] = ['paid', 'unpaid', 'compensated'];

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

const AbsencesTab: React.FC<Props> = ({ className, period }) => {
	const history = useHistory();
	const { url } = useRouteMatch();
	const {
		state: { activeDepartmentId, activeSection },
	} = useContext(AppContext);

	const [absences, setAbsences] = useState<IAbsence[]>([]);
	const [absenceTypes, setAbsenceTypes] = useState<IAbsenceType[]>([]);
	const [loading, setLoading] = useState(true);
	const [onlyWithAbsences, setOnlyWithAbsences] = useState(false);
	const [searchTerm, setSearchTerm] = useEmployeeSearch();
	const { isHHMM, setIsHHMM, formatHours } = useHoursFormat();

	useEffect(() => {
		if (!activeDepartmentId) return;
		setLoading(true);
		Promise.all([
			fetchAbsences(activeDepartmentId, period.id),
			fetchAbsenceTypes(activeDepartmentId),
		])
			.then(([absencesRes, typesRes]) => {
				setAbsences(absencesRes.data?.absences ?? absencesRes.data?.data ?? []);
				setAbsenceTypes(typesRes.data?.absence_types ?? typesRes.data?.data ?? []);
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	}, [activeDepartmentId, activeSection, period]);

	// Group absence types by category, sorted by position
	const typesByCategory = useMemo(() => {
		const grouped: Record<AbsenceCategory, IAbsenceType[]> = {
			paid: [],
			unpaid: [],
			compensated: [],
		};

		const activeTypes = (absenceTypes ?? []).filter((at) => at.is_active);
		activeTypes.sort((a, b) => a.position - b.position);

		activeTypes.forEach((at) => {
			if (grouped[at.category]) {
				grouped[at.category].push(at);
			}
		});

		return grouped;
	}, [absenceTypes]);

	// Build rows: one row per employee, with absence values per type
	const rows = useMemo(() => {
		const grouped: Record<number, Record<string, any>> = {};

		(absences ?? []).forEach((a) => {
			if (!grouped[a.employee_id]) {
				const { firstname, lastname, fullName, category } = getEmployeeName(a.employee, period.start_date, period.end_date);
				grouped[a.employee_id] = {
					employee_id: a.employee_id,
					employee_firstname: firstname,
					employee_lastname: lastname,
					employee_name: fullName,
					employee_category: category,
					_hasAbsences: false,
				};
			}
			const hours = a.total_hours ?? 0;
			const days = a.total_days ?? 0;
			grouped[a.employee_id][`abs_${a.absence_type_id}_hours`] = hours;
			grouped[a.employee_id][`abs_${a.absence_type_id}_days`] = days;

			if (hours > 0 || days > 0) {
				grouped[a.employee_id]._hasAbsences = true;
			}
		});

		let result = Object.values(grouped);

		// Filter by search term
		if (searchTerm) {
			const lower = searchTerm.toLowerCase();
			result = result.filter((r) => (r.employee_name as string).toLowerCase().includes(lower));
		}

		if (onlyWithAbsences) {
			result = result.filter((r) => r._hasAbsences);
		}

		return result.sort((a, b) => {
			const nameA = (a.employee_name as string).toLowerCase();
			const nameB = (b.employee_name as string).toLowerCase();
			return nameA.localeCompare(nameB);
		});
	}, [absences, searchTerm, onlyWithAbsences]);

	const parentUrl = url
		.replace(/\/hours$/, '')
		.replace(/\/absences$/, '')
		.replace(/\/bonuses$/, '')
		.replace(/\/summary$/, '');

	const getInitials = (firstname: string, lastname: string): string => {
		return `${(firstname || '')[0] ?? ''}${(lastname || '')[0] ?? ''}`.toUpperCase() || '?';
	};

	// Build grouped columns dynamically from absence types
	const columns = useMemo(() => {
		const cols: (ColumnGroupType<any> | ColumnType<any>)[] = [
			{
				title: 'Employé',
				dataIndex: 'employee_name',
				key: 'employee_name',
				width: 220,
				fixed: 'left' as const,
				render: (_: string, record: any) => {
					const initials = getInitials(record.employee_firstname, record.employee_lastname);
					const avatarColor = getAvatarColor(record.employee_name);
					return (
						<div
							className="employee-cell"
							onClick={() => history.push(`${parentUrl}/employee/${record.employee_id}`)}
						>
							<Tooltip title="Voir le profil">
								<a
									className="profile-link"
									href={`/app/team/collaborators/${record.employee_id}/dashboard`}
									onClick={(e) => e.stopPropagation()}
								>
									<i className="icon-eye" />
								</a>
							</Tooltip>
							<span
								className="avatar"
								style={{ background: avatarColor.bg, color: avatarColor.color }}
							>
								{initials}
							</span>
							<div className="employee-info">
								<span className="employee-link">{record.employee_name}</span>
								{record.employee_category && (
									<span className="employee-category">{record.employee_category}</span>
								)}
							</div>
						</div>
					);
				},
			},
		];

		CATEGORY_ORDER.forEach((category) => {
			const types = typesByCategory[category];
			if (!types || types.length === 0) return;

			const config = CATEGORY_CONFIG[category];

			const children: ColumnType<any>[] = types.map((at) => {
				const unitLabel = at.unit === 'hours' ? 'h' : 'j';
				const dataIndex = at.unit === 'hours' ? `abs_${at.id}_hours` : `abs_${at.id}_days`;

				return {
					title: (
						<div className="col-header-inner">
							<span className="col-header-name">{at.dayoff?.name ?? at.subcategory ?? `Type #${at.id}`}</span>
							<span className="col-header-unit">({unitLabel})</span>
						</div>
					),
					dataIndex,
					key: `abs_${at.id}`,
					width: 110,
					align: 'center' as const,
					className: `col-${category}`,
					render: (v: number | undefined) => {
						if (v == null || v === 0) {
							return <span className="zero-value">-</span>;
						}
						const formatted = at.unit === 'hours' ? formatHours(v) : v.toFixed(1);
						return <span className={`value-${category}`}>{formatted}</span>;
					},
				};
			});

			cols.push({
				title: <span className={`group-title group-title-${category}`}>{config.label}</span>,
				className: `col-group-${category}`,
				children,
			});
		});

		return cols;
	}, [typesByCategory, formatHours, parentUrl, history]);

	return (
		<div className={className}>
			{/* The counters of the Congés payés tab are the salarié's rights; these are what the
			planning holds for this period alone, which is why the two can disagree. */}
		<p className="period-scope">
			Absences posées au planning du {moment(period.start_date).format('DD/MM/YYYY')} au{' '}
			{moment(period.end_date).format('DD/MM/YYYY')}, approuvées à cette date. Une absence à cheval sur deux
			mois est comptée sur chacun pour sa part.
		</p>
		<div className="tab-toolbar">
				<EmployeeSearchBar value={searchTerm} onChange={setSearchTerm} />
				<div className="toolbar-right">
					<HoursToggle isHHMM={isHHMM} onChange={setIsHHMM} />
					<Checkbox checked={onlyWithAbsences} onChange={(e) => setOnlyWithAbsences(e.target.checked)}>
						Uniquement employés avec absences
					</Checkbox>
				</div>
			</div>

			<Spin spinning={loading}>
				<Table
					dataSource={rows}
					columns={columns}
					rowKey="employee_id"
					expandable={{
						// The toggle is one glyph wide; the default column reserved far more than that.
						columnWidth: 40,
                        expandedRowRender: (record: any) => (
                            <Table
                                size="small"
                                pagination={false}
                                rowKey="key"
                                dataSource={absences.filter((absence) => absence.employee_id === record.employee_id).reduce<any[]>((all, absence) => all.concat((absence.episodes ?? []).map((episode) => ({
                                    ...episode,
                                    key: `${absence.id}-${episode.shift_id}`,
                                    type: absence.absence_type?.dayoff?.name ?? absence.absence_type?.subcategory ?? 'Absence',
                                }))), [])}
                                columns={[
                                    { title: 'Type', dataIndex: 'type' },
                                    { title: 'Début', dataIndex: 'start_date' },
                                    { title: 'Fin', dataIndex: 'end_date' },
                                    { title: 'Heures', dataIndex: 'hours', render: (value: number) => formatHours(value) },
                                    { title: 'Jours', dataIndex: 'days' },
                                ]}
                                locale={{ emptyText: 'Détails indisponibles pour cette période historique' }}
                            />
                        ),
                    }}
                    pagination={false}
					scroll={{ x: 'max-content' }}
					size="small"
					bordered
					locale={{ emptyText: 'Aucune absence' }}
				/>
			</Spin>
		</div>
	);
};

export default styled(AbsencesTab)`
	.period-scope {
		margin: 0 0 12px;
		color: #6b7280;
		font-size: 12px;
	}

	.tab-toolbar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 16px;
		flex-wrap: wrap;
		gap: 12px;
	}

	.toolbar-right {
		display: flex;
		align-items: center;
		gap: 16px;
	}

	/* Employee cell */
	.employee-cell {
		display: flex;
		align-items: center;
		gap: 10px;
		cursor: pointer;
	}

	.avatar {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 34px;
		border-radius: 50%;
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
			color: #1890ff;
			background: #f0f5ff;
		}
	}

	.employee-info {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.employee-link {
		font-weight: 500;
		color: #262626;
		font-size: 13px;
	}

	.employee-category {
		font-size: 11px;
		color: #9ca3af;
		white-space: nowrap;
		line-height: 1.2;
	}

	/* Zero values */
	.zero-value {
		color: #d1d5db;
	}

	/* Non-zero colored values */
	.value-paid {
		color: #16a34a;
		font-weight: 600;
	}

	.value-unpaid {
		color: #d97706;
		font-weight: 600;
	}

	.value-compensated {
		color: #7c3aed;
		font-weight: 600;
	}

	/* Column header inner layout */
	.col-header-inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		line-height: 1.3;
	}

	.col-header-name {
		font-size: 12px;
		font-weight: 500;
	}

	.col-header-unit {
		font-size: 11px;
		color: #9ca3af;
		font-weight: 400;
	}

	/* Group title styles */
	.group-title {
		font-weight: 600;
		font-size: 12px;
	}

	.group-title-paid {
		color: #15803d;
	}

	.group-title-unpaid {
		color: #92400e;
	}

	.group-title-compensated {
		color: #6d28d9;
	}

	/* Group header backgrounds via Ant Design table class overrides */
	.ant-table {
		thead > tr:first-child {
			th.col-group-paid {
				background: #dcfce7 !important;
			}

			th.col-group-unpaid {
				background: #fef3c7 !important;
			}

			th.col-group-compensated {
				background: #ede9fe !important;
			}
		}

		/* Sub-column header cells inherit a lighter tint */
		thead > tr:nth-child(2) {
			th.col-paid {
				background: #f0fdf4 !important;
			}

			th.col-unpaid {
				background: #fffbeb !important;
			}

			th.col-compensated {
				background: #f5f3ff !important;
			}
		}

		/* Data cell subtle backgrounds for readability */
		tbody td.col-paid {
			background: #fafff7;
		}

		tbody td.col-unpaid {
			background: #fffef7;
		}

		tbody td.col-compensated {
			background: #faf9ff;
		}
	}

	/* Table styling tweaks */
	.ant-table-thead > tr > th {
		text-align: center;
		white-space: nowrap;
		font-size: 11px;
		text-transform: uppercase;
		letter-spacing: 0.3px;
	}

	.ant-table-tbody > tr > td {
		text-align: center;
		font-size: 13px;
	}

	.ant-table-tbody > tr > td:first-child {
		text-align: left;
	}

	.ant-table-thead > tr > th:first-child {
		text-align: left;
	}
`;
