import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { CloseOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Form, InputNumber, message, Modal, Popconfirm, Popover, Select, Spin, Tooltip } from 'antd';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { addBonus, deleteBonus, fetchBonuses, fetchBonusTemplates } from '../api';
import EmployeeSearchBar from '../components/EmployeeSearchBar';
import { getEmployeeName, IBonus, IBonusTemplate, IEmployee, IPeriod, IWorkedHour } from '../types';
import { useEmployeeSearch } from '../hooks';

interface Props {
	className?: string;
	period: IPeriod;
	refresh: () => void;
}

const CHIP_COLORS: Record<string, { bg: string; border: string; text: string }> = {
	dimanche: { bg: '#fff7ed', border: '#fed7aa', text: '#c2410c' },
	coupure: { bg: '#f5f3ff', border: '#ddd6fe', text: '#7c3aed' },
	panier: { bg: '#f0fdfa', border: '#99f6e4', text: '#0f766e' },
	nuit: { bg: '#eef2ff', border: '#c7d2fe', text: '#4338ca' },
	default: { bg: '#f0f5ff', border: '#d6e4ff', text: '#1d4ed8' },
};

const getChipColor = (templateName: string) => {
	const lower = (templateName ?? '').toLowerCase();
	for (const [key, color] of Object.entries(CHIP_COLORS)) {
		if (key !== 'default' && lower.includes(key)) return color;
	}
	return CHIP_COLORS.default;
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

const BonusesTab: React.FC<Props> = ({ className, period, refresh }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const {
		state: { activeDepartmentId, activeSection },
	} = useContext(AppContext);

	const [bonuses, setBonuses] = useState<IBonus[]>([]);
	const [templates, setTemplates] = useState<IBonusTemplate[]>([]);
	const [loading, setLoading] = useState(true);
	const [addingFor, setAddingFor] = useState<number | null>(null);
	const [massAddVisible, setMassAddVisible] = useState(false);
	const [massAddLoading, setMassAddLoading] = useState(false);
	const [searchTerm, setSearchTerm] = useEmployeeSearch();
	const [form] = Form.useForm();
	const [massForm] = Form.useForm();

	const loadData = () => {
		if (!activeDepartmentId) return;
		setLoading(true);
		Promise.all([
			fetchBonuses(activeDepartmentId, period.id),
			fetchBonusTemplates(activeDepartmentId),
		])
			.then(([bonusRes, templateRes]) => {
				setBonuses(bonusRes.data?.bonuses ?? bonusRes.data?.data ?? []);
				setTemplates(templateRes.data?.templates ?? templateRes.data?.data ?? []);
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	};

	useEffect(() => {
		loadData();
	}, [activeDepartmentId, activeSection, period.id]);

	const handleAdd = (employeeId: number) => {
		form.validateFields().then((values) => {
			if (!activeDepartmentId) return;
			addBonus(activeDepartmentId, period.id, {
				employee_id: employeeId,
				bonus_template_id: values.bonus_template_id,
				amount: values.amount,
				quantity: values.quantity ?? 1,
			})
				.then(() => {
					message.success(t('GLOBAL.SAVE_OK'));
					setAddingFor(null);
					form.resetFields();
					loadData();
				})
				.catch(handleError);
		});
	};

	const handleDelete = (bonusId: number) => {
		if (!activeDepartmentId) return;
		deleteBonus(activeDepartmentId, period.id, bonusId)
			.then(() => {
				message.success(t('GLOBAL.DELETE_OK'));
				loadData();
			})
			.catch(handleError);
	};

	const handleMassAdd = () => {
		massForm.validateFields().then((values) => {
			if (!activeDepartmentId) return;
			const employeeIds: number[] = values.employee_ids ?? [];
			if (employeeIds.length === 0) return;
			setMassAddLoading(true);
			Promise.all(
				employeeIds.map((empId) =>
					addBonus(activeDepartmentId, period.id, {
						employee_id: empId,
						bonus_template_id: values.bonus_template_id,
						amount: values.amount,
						quantity: values.quantity ?? 1,
					}),
				),
			)
				.then(() => {
					message.success(t('GLOBAL.SAVE_OK'));
					setMassAddVisible(false);
					massForm.resetFields();
					loadData();
				})
				.catch(handleError)
				.finally(() => setMassAddLoading(false));
		});
	};

	const isDraft = period.status === 'draft';

	// Build list of ALL employees from period.worked_hours, then attach their bonuses
	const rows = useMemo(() => {
		// Collect all employees from period data
		const employeeMap = new Map<number, { employee_id: number; employee?: IEmployee }>();

		// From worked_hours (all employees)
		(period.worked_hours ?? []).forEach((wh: IWorkedHour) => {
			if (!employeeMap.has(wh.employee_id)) {
				employeeMap.set(wh.employee_id, { employee_id: wh.employee_id, employee: wh.employee });
			}
		});

		// Also from bonuses (in case some employees have bonuses but no worked_hours)
		(bonuses ?? []).forEach((b) => {
			if (!employeeMap.has(b.employee_id)) {
				employeeMap.set(b.employee_id, { employee_id: b.employee_id, employee: b.employee });
			}
		});

		// Group bonuses by employee
		const bonusesByEmployee = new Map<number, IBonus[]>();
		(bonuses ?? []).forEach((b) => {
			const arr = bonusesByEmployee.get(b.employee_id) ?? [];
			arr.push(b);
			bonusesByEmployee.set(b.employee_id, arr);
		});

		// Build rows
		let result = Array.from(employeeMap.values()).map((emp) => {
			const { firstname, lastname, fullName, category } = getEmployeeName(emp.employee, period.start_date, period.end_date);
			const empBonuses = bonusesByEmployee.get(emp.employee_id) ?? [];
			const total = empBonuses.reduce((sum, b) => sum + b.amount * b.quantity, 0);

			return {
				employee_id: emp.employee_id,
				employee_firstname: firstname,
				employee_lastname: lastname,
				employee_name: fullName,
				employee_category: category,
				bonuses: empBonuses,
				total,
			};
		});

		// Filter by search term
		if (searchTerm) {
			const lower = searchTerm.toLowerCase();
			result = result.filter((r) => r.employee_name.toLowerCase().includes(lower));
		}

		// Sort: employees with bonuses first, then alphabetical
		result.sort((a, b) => {
			if (a.bonuses.length > 0 && b.bonuses.length === 0) return -1;
			if (a.bonuses.length === 0 && b.bonuses.length > 0) return 1;
			return a.employee_name.localeCompare(b.employee_name);
		});

		return result;
	}, [bonuses, period.worked_hours, searchTerm]);

	// Footer totals
	const footerTotals = useMemo(() => {
		const byTemplate: Record<string, { name: string; count: number; total: number }> = {};
		let grandTotal = 0;

		(bonuses ?? []).forEach((b) => {
			const name = b.template?.name ?? 'Prime';
			if (!byTemplate[name]) {
				byTemplate[name] = { name, count: 0, total: 0 };
			}
			byTemplate[name].count += b.quantity;
			byTemplate[name].total += b.amount * b.quantity;
			grandTotal += b.amount * b.quantity;
		});

		return { byTemplate: Object.values(byTemplate), grandTotal };
	}, [bonuses]);

	const getInitials = (firstname: string, lastname: string): string => {
		const f = firstname ? firstname.charAt(0).toUpperCase() : '';
		const l = lastname ? lastname.charAt(0).toUpperCase() : '';
		return `${f}${l}` || '?';
	};

	const addForm = (employeeId: number) => (
		<Form form={form} layout="vertical" style={{ width: 250 }}>
			<Form.Item name="bonus_template_id" label="Modèle" rules={[{ required: true }]}>
				<Select placeholder="Choisir...">
					{templates.map((tpl) => (
						<Select.Option key={tpl.id} value={tpl.id}>
							{tpl.name}
						</Select.Option>
					))}
				</Select>
			</Form.Item>
			<Form.Item name="amount" label="Montant" rules={[{ required: true }]}>
				<InputNumber style={{ width: '100%' }} min={0} step={0.01} />
			</Form.Item>
			<Form.Item name="quantity" label="Quantité" initialValue={1}>
				<InputNumber style={{ width: '100%' }} min={0.01} step={1} />
			</Form.Item>
			<Button type="primary" size="small" block onClick={() => handleAdd(employeeId)}>
				{t('GLOBAL.ADD')}
			</Button>
		</Form>
	);

	return (
		<div className={className}>
			<div className="tab-toolbar">
				<EmployeeSearchBar value={searchTerm} onChange={setSearchTerm} />
				<div className="toolbar-spacer" />
				{isDraft && (
					<Button
						icon={<PlusOutlined />}
						onClick={() => setMassAddVisible(true)}
					>
						Ajout en masse
					</Button>
				)}
			</div>

			<Spin spinning={loading}>
				<div className="bonus-layout">
					<div className="bonus-header-row">
						<div className="col-employee">Employé</div>
						<div className="col-primes">Primes attribuées</div>
						<div className="col-total">Total</div>
					</div>

					{rows.map((row) => {
						const avatarColor = getAvatarColor(row.employee_name);
						const hasBonuses = row.bonuses.length > 0;

						return (
							<div key={row.employee_id} className="bonus-employee-row">
								<div className="col-employee">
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
											<span className="employee-name">{row.employee_name}</span>
											{row.employee_category && (
												<span className="employee-category">{row.employee_category}</span>
											)}
										</div>
									</div>
								</div>
								<div className="col-primes">
									<div className="chips-container">
										{row.bonuses.map((b: IBonus) => {
											const chipColor = getChipColor(b.template?.name ?? '');
											return (
												<span
													key={b.id}
													className="bonus-chip"
													style={{
														backgroundColor: chipColor.bg,
														borderColor: chipColor.border,
														color: chipColor.text,
													}}
												>
													<span className="chip-name">{b.template?.name ?? 'Prime'}</span>
													<span className="chip-amount">
														{(b.amount * b.quantity).toFixed(2)} EUR
													</span>
													{isDraft && (
														<Popconfirm
															title={t('GLOBAL.SURE_TO_DELETE')}
															onConfirm={() => handleDelete(b.id)}
														>
															<CloseOutlined className="chip-remove" />
														</Popconfirm>
													)}
												</span>
											);
										})}
										{isDraft && (
											<Popover
												content={addForm(row.employee_id)}
												title="Ajouter une prime"
												trigger="click"
												open={addingFor === row.employee_id}
												onOpenChange={(v) => {
													setAddingFor(v ? row.employee_id : null);
													if (!v) form.resetFields();
												}}
											>
												<button className="add-chip-btn">
													<PlusOutlined /> {hasBonuses ? 'Ajouter' : 'Ajouter une prime'}
												</button>
											</Popover>
										)}
									</div>
								</div>
								<div className="col-total">
									{hasBonuses ? (
										<span className="total-amount">{row.total.toFixed(2)}</span>
									) : (
										<span className="zero-value">-</span>
									)}
								</div>
							</div>
						);
					})}

					{rows.length === 0 && !loading && (
						<div className="bonus-empty">Aucune prime</div>
					)}

					{bonuses.length > 0 && (
						<div className="bonus-footer-row">
							<div className="col-employee">
								<strong>Total primes</strong>
							</div>
							<div className="col-primes">
								<div className="footer-breakdown">
									{footerTotals.byTemplate.map((item) => (
										<span key={item.name} className="breakdown-item">
											{item.name}: {item.count}x = {item.total.toFixed(2)} EUR
										</span>
									))}
								</div>
							</div>
							<div className="col-total">
								<strong className="grand-total">{footerTotals.grandTotal.toFixed(2)}</strong>
							</div>
						</div>
					)}
				</div>
			</Spin>

			<Modal
				title="Ajout en masse"
				visible={massAddVisible}
				onCancel={() => {
					setMassAddVisible(false);
					massForm.resetFields();
				}}
				onOk={handleMassAdd}
				confirmLoading={massAddLoading}
				okText={t('GLOBAL.ADD')}
				cancelText={t('GLOBAL.CANCEL')}
			>
				<Form form={massForm} layout="vertical">
					<Form.Item
						name="employee_ids"
						label="Employés"
						rules={[{ required: true, message: 'Sélectionnez au moins un employé' }]}
					>
						<Select
							mode="multiple"
							placeholder="Sélectionner des employés..."
							filterOption={(input, option) =>
								(option?.children as unknown as string ?? '').toLowerCase().includes(input.toLowerCase())
							}
						>
							{(period.worked_hours ?? []).map((wh: IWorkedHour) => {
								const { fullName } = getEmployeeName(wh.employee, period.start_date, period.end_date);
								return (
									<Select.Option key={wh.employee_id} value={wh.employee_id}>
										{fullName}
									</Select.Option>
								);
							})}
						</Select>
					</Form.Item>
					<Form.Item
						name="bonus_template_id"
						label="Modèle de prime"
						rules={[{ required: true }]}
					>
						<Select placeholder="Choisir...">
							{templates.map((tpl) => (
								<Select.Option key={tpl.id} value={tpl.id}>
									{tpl.name}
								</Select.Option>
							))}
						</Select>
					</Form.Item>
					<Form.Item name="amount" label="Montant" rules={[{ required: true }]}>
						<InputNumber style={{ width: '100%' }} min={0} step={0.01} />
					</Form.Item>
					<Form.Item name="quantity" label="Quantité" initialValue={1}>
						<InputNumber style={{ width: '100%' }} min={0.01} step={1} />
					</Form.Item>
				</Form>
			</Modal>
		</div>
	);
};

export default styled(BonusesTab)`
	.tab-toolbar {
		display: flex;
		align-items: center;
		margin-bottom: 16px;
		gap: 12px;

		.toolbar-spacer {
			flex: 1;
		}
	}

	.bonus-layout {
		border: 1px solid #f0f0f0;
		border-radius: 6px;
		overflow: hidden;
	}

	.bonus-header-row {
		display: flex;
		align-items: center;
		background: #fafafa;
		border-bottom: 1px solid #f0f0f0;
		padding: 10px 16px;

		.col-employee,
		.col-primes,
		.col-total {
			font-size: 11px;
			font-weight: 600;
			color: #6b7280;
			text-transform: uppercase;
			letter-spacing: 0.5px;
		}

		.col-employee {
			width: 260px;
			flex-shrink: 0;
		}

		.col-primes {
			flex: 1;
		}

		.col-total {
			width: 100px;
			flex-shrink: 0;
			text-align: right;
		}
	}

	.bonus-employee-row {
		display: flex;
		align-items: center;
		padding: 12px 16px;
		border-bottom: 1px solid #f5f5f5;
		transition: background 0.15s;
		min-height: 56px;

		&:hover {
			background: #f9fafb;
		}

		&:last-child {
			border-bottom: none;
		}

		.col-employee {
			width: 260px;
			flex-shrink: 0;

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
						color: ${colors.blue};
						background: #f0f5ff;
					}
				}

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

		.col-primes {
			flex: 1;

			.chips-container {
				display: flex;
				flex-wrap: wrap;
				gap: 8px;
				align-items: center;

				.bonus-chip {
					display: inline-flex;
					align-items: center;
					gap: 6px;
					padding: 4px 10px;
					border: 1px solid;
					border-radius: 16px;
					font-size: 12px;
					font-weight: 500;
					white-space: nowrap;

					.chip-name {
						font-weight: 600;
					}

					.chip-amount {
						font-variant-numeric: tabular-nums;
					}

					.chip-remove {
						font-size: 10px;
						cursor: pointer;
						opacity: 0.6;
						transition: opacity 0.15s;
						margin-left: 2px;

						&:hover {
							opacity: 1;
						}
					}
				}

				.add-chip-btn {
					display: inline-flex;
					align-items: center;
					gap: 4px;
					padding: 4px 10px;
					border: 1px dashed #d9d9d9;
					border-radius: 16px;
					background: transparent;
					color: #9ca3af;
					font-size: 12px;
					cursor: pointer;
					transition: all 0.2s;
					white-space: nowrap;

					&:hover {
						border-color: ${colors.green};
						color: ${colors.green};
					}
				}
			}
		}

		.col-total {
			width: 100px;
			flex-shrink: 0;
			text-align: right;

			.total-amount {
				font-weight: 700;
				font-size: 14px;
				color: #374151;
				font-variant-numeric: tabular-nums;
			}

			.zero-value {
				color: #d1d5db;
			}
		}
	}

	.bonus-empty {
		padding: 40px;
		text-align: center;
		color: #9ca3af;
		font-size: 13px;
	}

	.bonus-footer-row {
		display: flex;
		align-items: center;
		padding: 12px 16px;
		background: #f9fafb;
		border-top: 2px solid #e5e7eb;
		min-height: 48px;

		.col-employee {
			width: 260px;
			flex-shrink: 0;

			strong {
				font-size: 13px;
				color: ${colors.blue};
			}
		}

		.col-primes {
			flex: 1;

			.footer-breakdown {
				display: flex;
				flex-wrap: wrap;
				gap: 16px;

				.breakdown-item {
					font-size: 12px;
					color: #6b7280;
					font-variant-numeric: tabular-nums;
				}
			}
		}

		.col-total {
			width: 100px;
			flex-shrink: 0;
			text-align: right;

			.grand-total {
				font-size: 15px;
				color: #c2410c;
				font-variant-numeric: tabular-nums;
			}
		}
	}
`;
