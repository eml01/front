import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { EditOutlined, InfoCircleOutlined, SettingOutlined } from '@ant-design/icons';
import { Button, InputNumber, message, Spin, Tag, Tooltip } from 'antd';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { calculateMeals, fetchMeals, updateEmployeeMeal } from '../api';
import EmployeeSearchBar from '../components/EmployeeSearchBar';
import { useEmployeeSearch } from '../hooks';
import {
	getEmployeeName,
	IEmployeeMeal,
	IMealRuleGroup,
	IMealRuleGroupSubtotals,
	IMealsGroupedResponse,
	IPeriod,
	MealType,
} from '../types';

const MEAL_TYPE_TAG: Record<string, { color: string; label: string }> = {
	AN: { color: 'blue', label: 'AN' },
	PP: { color: 'green', label: 'PP' },
	TR: { color: 'orange', label: 'TR' },
	ICN: { color: 'purple', label: 'ICN' },
};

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

const getInitials = (firstname: string, lastname: string): string => {
	const f = firstname ? firstname.charAt(0).toUpperCase() : '';
	const l = lastname ? lastname.charAt(0).toUpperCase() : '';
	return `${f}${l}` || '?';
};

interface Props {
	className?: string;
	period: IPeriod;
	refresh: () => void;
}

const MealsTab: React.FC<Props> = ({ className, period, refresh }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const history = useHistory();
	const {
		state: { activeDepartmentId, activeSection, userCategories },
	} = useContext(AppContext);

	const [grouped, setGrouped] = useState<IMealsGroupedResponse | null>(null);
	const [loading, setLoading] = useState(true);
	const [editMode, setEditMode] = useState(false);
	const [editValues, setEditValues] = useState<Record<number, number>>({});
	const [savingIds, setSavingIds] = useState<Set<number>>(new Set());
	const [searchTerm, setSearchTerm] = useEmployeeSearch();

	const loadData = () => {
		if (!activeDepartmentId) return;
		setLoading(true);
		const request = period.status === 'draft'
			? calculateMeals(activeDepartmentId, period.id)
			: fetchMeals(activeDepartmentId, period.id);
		request
			.then((res) => {
				setGrouped(res.data?.grouped ?? null);
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	};

	useEffect(() => {
		loadData();
	}, [activeDepartmentId, activeSection, period.id]);

	const isDraft = period.status === 'draft';
	const hasANGroup = grouped?.groups.some((g) => g.meal_type === 'AN') ?? false;

	/* ── Edit mode (AN meals_taken only) ─────────────────── */

	const handleStartEdit = () => {
		if (!grouped) return;
		const values: Record<number, number> = {};
		grouped.groups
			.filter((g) => g.meal_type === 'AN')
			.forEach((g) => {
				g.employees.forEach((m) => {
					values[m.id] = m.meals_taken ?? m.meals_due;
				});
			});
		setEditValues(values);
		setEditMode(true);
	};

	const handleSaveEdit = () => {
		if (!activeDepartmentId || !grouped) return;

		const allANMeals: IEmployeeMeal[] = [];
		grouped.groups
			.filter((g) => g.meal_type === 'AN')
			.forEach((g) => allANMeals.push(...g.employees));

		const updates = allANMeals
			.filter((m) => {
				const newVal = editValues[m.id] ?? 0;
				const oldVal = m.meals_taken ?? m.meals_due;
				return newVal !== oldVal;
			})
			.map((m) => ({ id: m.id, meals_taken: editValues[m.id] ?? 0 }));

		if (updates.length === 0) {
			setEditMode(false);
			return;
		}

		const ids = new Set(updates.map((u) => u.id));
		setSavingIds(ids);

		Promise.all(
			updates.map((u) =>
				updateEmployeeMeal(activeDepartmentId, period.id, u.id, { meals_taken: u.meals_taken }),
			),
		)
			.then(() => {
				message.success(t('PAY_FRANCE.MEALS_TAKEN_UPDATED'));
				setEditMode(false);
				loadData();
			})
			.catch(handleError)
			.finally(() => setSavingIds(new Set()));
	};

	/* ── Filtering ──────────────────────────────────────── */

	const filteredGroups = useMemo(() => {
		if (!grouped) return [];
		const lower = searchTerm.toLowerCase();
		return grouped.groups
			.map((group) => ({
				...group,
				employees: searchTerm
					? group.employees.filter((m) =>
							getEmployeeName(m.employee, period.start_date, period.end_date).fullName.toLowerCase().includes(lower),
						)
					: group.employees,
			}))
			.filter((g) => g.employees.length > 0);
	}, [grouped, searchTerm]);

	const filteredUncovered = useMemo(() => {
		if (!grouped) return [];
		if (!searchTerm) return grouped.uncovered_employees;
		const lower = searchTerm.toLowerCase();
		return grouped.uncovered_employees.filter((m) =>
			getEmployeeName(m.employee, period.start_date, period.end_date).fullName.toLowerCase().includes(lower),
		);
	}, [grouped, searchTerm]);

	/* ── Render helpers ─────────────────────────────────── */

	const renderColumnsForType = (mealType: MealType) => {
		switch (mealType) {
			case 'AN':
				return (
					<>
						<div className="col-value">{t('PAY_FRANCE.MEALS_DUE')}</div>
						<div className="col-value">{t('PAY_FRANCE.MEALS_TAKEN')}</div>
						<div className="col-value">ICN</div>
						<div className="col-value">{t('PAY_FRANCE.AN_AMOUNT')}</div>
						<div className="col-value">{t('PAY_FRANCE.ICN_AMOUNT')}</div>
						<div className="col-total">Total</div>
					</>
				);
			case 'PP':
				return (
					<>
						<div className="col-value">{t('PAY_FRANCE.MEALS_DUE')}</div>
						<div className="col-total">{t('PAY_FRANCE.AMOUNT')}</div>
					</>
				);
			case 'TR':
				return (
					<>
						<div className="col-value">{t('PAY_FRANCE.MEALS_DUE')}</div>
						<div className="col-value">{t('PAY_FRANCE.TR_COUNT')}</div>
						<div className="col-value">{t('PAY_FRANCE.TR_EMPLOYER')}</div>
						<div className="col-total">{t('PAY_FRANCE.TR_EMPLOYEE')}</div>
					</>
				);
			default:
				return (
					<>
						<div className="col-value">{t('PAY_FRANCE.MEALS_DUE')}</div>
						<div className="col-total">Total</div>
					</>
				);
		}
	};

	const renderRowForType = (meal: IEmployeeMeal, mealType: MealType) => {
		switch (mealType) {
			case 'AN':
				return (
					<>
						<div className="col-value">{meal.meals_due}</div>
						<div className="col-value">
							{editMode ? (
								<InputNumber
									size="small"
									min={0}
									max={meal.meals_due}
									value={editValues[meal.id] ?? meal.meals_taken ?? meal.meals_due}
									onChange={(v) =>
										setEditValues((prev) => ({ ...prev, [meal.id]: v ?? 0 }))
									}
									disabled={savingIds.has(meal.id)}
									style={{ width: 70 }}
								/>
							) : (
								meal.meals_taken ?? meal.meals_due
							)}
						</div>
						<div className="col-value">{meal.compensatory_meals}</div>
						<div className="col-value">{meal.an_amount.toFixed(2)} &euro;</div>
						<div className="col-value">{meal.icn_amount.toFixed(2)} &euro;</div>
						<div className="col-total">
							<span className="total-amount">{meal.total_amount.toFixed(2)}</span>
						</div>
					</>
				);
			case 'PP':
				return (
					<>
						<div className="col-value">{meal.meals_due}</div>
						<div className="col-total">
							<span className="total-amount">{meal.pp_amount.toFixed(2)}</span>
						</div>
					</>
				);
			case 'TR':
				return (
					<>
						<div className="col-value">{meal.meals_due}</div>
						<div className="col-value">{meal.tr_count}</div>
						<div className="col-value">{meal.tr_employer_amount.toFixed(2)} &euro;</div>
						<div className="col-total">
							<span className="total-amount">{meal.tr_employee_amount.toFixed(2)}</span>
						</div>
					</>
				);
			default:
				return (
					<>
						<div className="col-value">{meal.meals_due}</div>
						<div className="col-total">
							<span className="total-amount">{meal.total_amount.toFixed(2)}</span>
						</div>
					</>
				);
		}
	};

	const renderSubtotals = (sub: IMealRuleGroupSubtotals, mealType: MealType) => {
		switch (mealType) {
			case 'AN':
				return (
					<>
						<div className="col-value"><strong>{sub.meals_due}</strong></div>
						<div className="col-value" />
						<div className="col-value" />
						<div className="col-value"><strong>{sub.an_amount.toFixed(2)} &euro;</strong></div>
						<div className="col-value"><strong>{sub.icn_amount.toFixed(2)} &euro;</strong></div>
						<div className="col-total">
							<strong className="grand-total">{sub.total_amount.toFixed(2)}</strong>
						</div>
					</>
				);
			case 'PP':
				return (
					<>
						<div className="col-value"><strong>{sub.meals_due}</strong></div>
						<div className="col-total">
							<strong className="grand-total">{sub.pp_amount.toFixed(2)}</strong>
						</div>
					</>
				);
			case 'TR':
				return (
					<>
						<div className="col-value"><strong>{sub.meals_due}</strong></div>
						<div className="col-value"><strong>{sub.tr_count}</strong></div>
						<div className="col-value"><strong>{sub.tr_employer_amount.toFixed(2)} &euro;</strong></div>
						<div className="col-total">
							<strong className="grand-total">{sub.total_amount.toFixed(2)}</strong>
						</div>
					</>
				);
			default:
				return (
					<>
						<div className="col-value"><strong>{sub.meals_due}</strong></div>
						<div className="col-total">
							<strong className="grand-total">{sub.total_amount.toFixed(2)}</strong>
						</div>
					</>
				);
		}
	};

	const renderEmployeeCell = (meal: IEmployeeMeal) => {
		const { firstname, lastname, fullName, category } = getEmployeeName(meal.employee, period.start_date, period.end_date);
		const avatarColor = getAvatarColor(fullName);
		return (
			<div className="col-employee">
				<div className="employee-cell">
					<Tooltip title="Voir le profil">
						<a
							className="profile-link"
							href={`/app/team/collaborators/${meal.employee_id}/dashboard`}
							onClick={(e) => e.stopPropagation()}
						>
							<i className="icon-eye" />
						</a>
					</Tooltip>
					<div className="avatar" style={{ background: avatarColor.bg, color: avatarColor.color }}>
						{getInitials(firstname, lastname)}
					</div>
					<div className="employee-info">
						<span className="employee-name">{fullName}</span>
						{category && (
							<span className="employee-category">{category}</span>
						)}
					</div>
				</div>
			</div>
		);
	};

	const renderGroup = (group: IMealRuleGroup) => {
		const tagInfo = MEAL_TYPE_TAG[group.meal_type] ?? { color: 'default', label: group.meal_type };
		const categoryNames = group.is_default || !group.conditions?.roles?.length
			? null
			: group.conditions.roles
				.map((id) => (userCategories ?? []).find((c) => Number(c.id) === id)?.name)
				.filter(Boolean);
		return (
			<div key={group.rule_id} className="rule-group">
				<div className="group-header">
					<Tag color={tagInfo.color}>{tagInfo.label}</Tag>
					<span className="group-name">{group.rule_name}</span>
					<span className="group-meta">
						{group.amount.toFixed(2)} &euro;/{t('PAY_FRANCE.PER_MEAL')}
					</span>
					<span className="group-meta">
						{group.employees.length} {t('PAY_FRANCE.EMPLOYEES')}
					</span>
					{categoryNames && categoryNames.length > 0 && (
						<span className="group-categories">
							{categoryNames.join(', ')}
						</span>
					)}
					<div className="group-spacer" />
					<span className="group-total">{group.subtotals.total_amount.toFixed(2)} &euro;</span>
				</div>
				<div className="meal-layout">
					<div className="meal-header-row">
						<div className="col-employee">{t('PAY_FRANCE.EMPLOYEE')}</div>
						{renderColumnsForType(group.meal_type)}
					</div>
					{group.employees.map((meal) => (
						<div key={meal.id} className="meal-employee-row">
							{renderEmployeeCell(meal)}
							{renderRowForType(meal, group.meal_type)}
						</div>
					))}
					{group.employees.length > 1 && (
						<div className="meal-footer-row">
							<div className="col-employee">
								<strong>{t('PAY_FRANCE.SUBTOTAL')}</strong>
							</div>
							{renderSubtotals(group.subtotals, group.meal_type)}
						</div>
					)}
				</div>
			</div>
		);
	};

	return (
		<div className={className}>
			{/* Toolbar */}
			<div className="tab-toolbar">
				<EmployeeSearchBar value={searchTerm} onChange={setSearchTerm} />
				<div className="toolbar-spacer" />
				<Button
					icon={<SettingOutlined />}
					onClick={() => history.push('/app/settings/hr/meal-settings')}
				>
					{t('MEAL_SETTINGS.RULES_TITLE')}
				</Button>
				{isDraft && hasANGroup && !editMode && (
					<Button icon={<EditOutlined />} onClick={handleStartEdit}>
						{t('PAY_FRANCE.EDIT_MEALS_TAKEN')}
					</Button>
				)}
				{editMode && (
					<>
						<Button onClick={() => setEditMode(false)}>{t('GLOBAL.CANCEL')}</Button>
						<Button type="primary" onClick={handleSaveEdit} loading={savingIds.size > 0}>
							{t('GLOBAL.SAVE')}
						</Button>
					</>
				)}
				</div>

			<Spin spinning={loading}>
				{/* Empty state */}
				{!loading && grouped && filteredGroups.length === 0 && filteredUncovered.length === 0 && (
					<div className="meal-empty">{t('PAY_FRANCE.NO_MEALS')}</div>
				)}

				{/* Rule groups */}
				{filteredGroups.map(renderGroup)}

				{/* Uncovered employees */}
				{filteredUncovered.length > 0 && (
					<div className="rule-group">
						<div className="group-header uncovered-header">
							<Tag color="default">{t('MEAL_SETTINGS.UNCOVERED_EMPLOYEES')}</Tag>
							<span className="group-meta">
								{filteredUncovered.length} {t('PAY_FRANCE.EMPLOYEES')}
							</span>
							<Tooltip title={t('MEAL_SETTINGS.UNCOVERED_HELP')}>
								<InfoCircleOutlined style={{ color: '#9ca3af' }} />
							</Tooltip>
						</div>
						<div className="meal-layout">
							<div className="meal-header-row">
								<div className="col-employee">{t('PAY_FRANCE.EMPLOYEE')}</div>
								<div className="col-value">{t('PAY_FRANCE.MEALS_DUE')}</div>
								<div className="col-total">Total</div>
							</div>
							{filteredUncovered.map((meal) => (
								<div key={meal.id} className="meal-employee-row">
									{renderEmployeeCell(meal)}
									<div className="col-value">{meal.meals_due}</div>
									<div className="col-total">
										<span className="total-amount">{meal.total_amount.toFixed(2)}</span>
									</div>
								</div>
							))}
						</div>
					</div>
				)}

				{/* Grand total */}
				{grouped && grouped.totals.total_employees > 0 && !searchTerm && (
					<div className="grand-total-bar">
						<span className="total-label">
							{t('PAY_FRANCE.GRAND_TOTAL')} &mdash; {grouped.totals.total_employees} {t('PAY_FRANCE.EMPLOYEES')}
						</span>
						<span className="total-value">{grouped.totals.total_amount.toFixed(2)} &euro;</span>
					</div>
				)}
			</Spin>
		</div>
	);
};

export default styled(MealsTab)`
	.tab-toolbar {
		display: flex;
		align-items: center;
		margin-bottom: 16px;
		gap: 12px;

		.toolbar-spacer {
			flex: 1;
		}
	}

	.rule-group {
		margin-bottom: 20px;
	}

	.group-header {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 16px;
		background: #f0f9ff;
		border: 1px solid #bae6fd;
		border-bottom: none;
		border-radius: 8px 8px 0 0;

		.group-name {
			font-weight: 600;
			font-size: 14px;
			color: #1e3a5f;
		}

		.group-meta {
			font-size: 12px;
			color: #6b7280;
		}

		.group-categories {
			font-size: 12px;
			color: #4b5563;
			font-style: italic;
			padding: 2px 8px;
			background: #f0f5ff;
			border-radius: 4px;
		}

		.group-spacer {
			flex: 1;
		}

		.group-total {
			font-weight: 700;
			font-size: 15px;
			color: #c2410c;
			font-variant-numeric: tabular-nums;
		}

		&.uncovered-header {
			background: #fffbeb;
			border-color: #fde68a;
		}
	}

	.meal-layout {
		border: 1px solid #e5e7eb;
		border-radius: 0 0 6px 6px;
		overflow: hidden;
	}

	.meal-header-row {
		display: flex;
		align-items: center;
		background: #fafafa;
		border-bottom: 1px solid #f0f0f0;
		padding: 10px 16px;

		> div {
			font-size: 11px;
			font-weight: 600;
			color: #6b7280;
			text-transform: uppercase;
			letter-spacing: 0.5px;
		}
	}

	.col-employee {
		width: 240px;
		flex-shrink: 0;
	}

	.col-value {
		flex: 1;
		min-width: 80px;
		text-align: right;
		padding-right: 12px;
	}

	.col-total {
		width: 100px;
		flex-shrink: 0;
		text-align: right;
	}

	.meal-employee-row {
		display: flex;
		align-items: center;
		padding: 10px 16px;
		border-bottom: 1px solid #f5f5f5;
		transition: background 0.15s;
		min-height: 50px;
		font-size: 13px;

		&:hover {
			background: #f9fafb;
		}

		&:last-child {
			border-bottom: none;
		}

		.col-employee {
			.employee-cell {
				display: flex;
				align-items: center;
				gap: 10px;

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

				.avatar {
					width: 32px;
					height: 32px;
					border-radius: 50%;
					display: flex;
					align-items: center;
					justify-content: center;
					font-size: 11px;
					font-weight: 700;
					flex-shrink: 0;
				}

				.employee-info {
					display: flex;
					flex-direction: column;
					min-width: 0;
				}

				.employee-name {
					font-weight: 500;
					font-size: 13px;
					color: #374151;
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

		.col-value {
			font-variant-numeric: tabular-nums;
		}

		.col-total {
			.total-amount {
				font-weight: 700;
				font-size: 14px;
				color: #374151;
				font-variant-numeric: tabular-nums;
			}
		}
	}

	.meal-empty {
		padding: 40px;
		text-align: center;
		color: #9ca3af;
		font-size: 13px;
	}

	.meal-footer-row {
		display: flex;
		align-items: center;
		padding: 12px 16px;
		background: #f9fafb;
		border-top: 2px solid #e5e7eb;
		min-height: 48px;
		font-size: 13px;

		.col-employee {
			strong {
				font-size: 13px;
				color: ${colors.blue};
			}
		}

		.col-value {
			font-variant-numeric: tabular-nums;
		}

		.col-total {
			.grand-total {
				font-size: 15px;
				color: #c2410c;
				font-variant-numeric: tabular-nums;
			}
		}
	}

	.grand-total-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 14px 20px;
		background: #f0fdf4;
		border: 1px solid #bbf7d0;
		border-radius: 8px;

		.total-label {
			font-size: 14px;
			font-weight: 600;
			color: #166534;
		}

		.total-value {
			font-size: 18px;
			font-weight: 700;
			color: #c2410c;
			font-variant-numeric: tabular-nums;
		}
	}
`;
