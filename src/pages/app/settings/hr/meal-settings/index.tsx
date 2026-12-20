import AppContext from '@/pages/app/context';
import {
	deleteMealRule,
	fetchMealRules,
	reorderMealRules,
} from '@/pages/app/reports/pay-france/api';
import { IMealRule } from '@/pages/app/reports/pay-france/types';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import {
	ArrowDownOutlined,
	ArrowUpOutlined,
	DeleteOutlined,
	EditOutlined,
} from '@ant-design/icons';
import {
	Button,
	message,
	Modal,
	Spin,
	Table,
	Tag,
	Tooltip,
} from 'antd';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import DrawerMealRule from './components/DrawerMealRule';

const MEAL_TYPE_COLORS: Record<string, string> = {
	AN: 'blue',
	PP: 'green',
	TR: 'orange',
};

interface Props {
	className?: string;
}

const HrMealSettings: React.FC<Props> = ({ className }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const {
		state: { activeDepartmentId, userCategories },
	} = useContext(AppContext);

	const [loading, setLoading] = useState(false);
	const [rules, setRules] = useState<IMealRule[]>([]);
	const [drawerVisible, setDrawerVisible] = useState(false);
	const [editingRule, setEditingRule] = useState<IMealRule | null>(null);

	const loadRules = useCallback(() => {
		if (!activeDepartmentId) return;
		setLoading(true);
		fetchMealRules(activeDepartmentId)
			.then(({ data }) => {
				setRules(data?.rules ?? []);
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	}, [activeDepartmentId]);

	useEffect(() => {
		loadRules();
	}, [loadRules]);

	const handleCreate = () => {
		setEditingRule(null);
		setDrawerVisible(true);
	};

	const handleEdit = (rule: IMealRule) => {
		setEditingRule(rule);
		setDrawerVisible(true);
	};

	const handleDelete = (rule: IMealRule) => {
		Modal.confirm({
			title: t('MEAL_SETTINGS.DELETE_RULE'),
			content: t('MEAL_SETTINGS.DELETE_RULE_CONFIRM', { name: rule.name }),
			okText: t('GLOBAL.REMOVE'),
			okType: 'danger',
			cancelText: t('GLOBAL.CANCEL'),
			onOk: async () => {
				if (!activeDepartmentId) return;
				try {
					await deleteMealRule(activeDepartmentId, rule.id);
					message.success(t('MEAL_SETTINGS.DELETE_SUCCESS'));
					loadRules();
				} catch (err) {
					handleError(err);
				}
			},
		});
	};

	const handleMoveUp = async (index: number) => {
		if (index === 0 || !activeDepartmentId) return;
		const newRules = [...rules];
		[newRules[index - 1], newRules[index]] = [newRules[index], newRules[index - 1]];
		const ids = newRules.map((r) => r.id);
		try {
			await reorderMealRules(activeDepartmentId, ids);
			setRules(newRules);
		} catch (err) {
			handleError(err);
		}
	};

	const handleMoveDown = async (index: number) => {
		if (index >= rules.length - 1 || !activeDepartmentId) return;
		const newRules = [...rules];
		[newRules[index], newRules[index + 1]] = [newRules[index + 1], newRules[index]];
		const ids = newRules.map((r) => r.id);
		try {
			await reorderMealRules(activeDepartmentId, ids);
			setRules(newRules);
		} catch (err) {
			handleError(err);
		}
	};

	const handleDrawerSave = () => {
		loadRules();
		message.success(t('MEAL_SETTINGS.SAVE_SUCCESS'));
	};

	const columns = [
		{
			title: '#',
			key: 'priority',
			width: 40,
			render: (_: unknown, __: IMealRule, index: number) => (
				<span style={{ color: '#999', fontSize: 12 }}>{index + 1}</span>
			),
		},
		{
			title: t('MEAL_SETTINGS.RULE_NAME'),
			dataIndex: 'name',
			key: 'name',
			render: (name: string, rule: IMealRule) => (
				<div className="rule-name-cell">
					<span className="rule-name">{name}</span>
					{rule.is_default && (
						<Tag color="default" className="default-tag">
							{t('MEAL_SETTINGS.IS_DEFAULT')}
						</Tag>
					)}
				</div>
			),
		},
		{
			title: t('MEAL_SETTINGS.TYPE_LABEL'),
			dataIndex: 'meal_type',
			key: 'meal_type',
			width: 80,
			render: (type: string) => (
				<Tag color={MEAL_TYPE_COLORS[type] ?? 'default'}>{type}</Tag>
			),
		},
		{
			title: t('MEAL_SETTINGS.CALC_SHORT'),
			dataIndex: 'calculation_method',
			key: 'calculation_method',
			width: 130,
			render: (method: string) => (
				<span style={{ fontSize: 13 }}>
					{t(`MEAL_SETTINGS.CALC_${method.toUpperCase()}`)}
				</span>
			),
		},
		{
			title: t('MEAL_SETTINGS.CONDITIONS'),
			key: 'conditions',
			width: 200,
			render: (_: unknown, rule: IMealRule) => {
				if (rule.is_default || !rule.conditions?.roles?.length) {
					return <Tag>{t('MEAL_SETTINGS.ALL_CATEGORIES')}</Tag>;
				}
				const names = rule.conditions.roles
					.map((roleId) => (userCategories ?? []).find((c) => Number(c.id) === roleId)?.name)
					.filter(Boolean);
				return (
					<div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
						{names.map((n) => (
							<Tag key={n} color="blue">{n}</Tag>
						))}
					</div>
				);
			},
		},
		{
			title: t('MEAL_SETTINGS.AMOUNT_LABEL'),
			dataIndex: 'amount_per_meal',
			key: 'amount_per_meal',
			width: 90,
			align: 'right' as const,
			render: (val: number) => (
				<strong>{val.toFixed(2)}&nbsp;&euro;</strong>
			),
		},
		{
			title: t('MEAL_SETTINGS.ACTIVE'),
			dataIndex: 'is_active',
			key: 'is_active',
			width: 60,
			align: 'center' as const,
			render: (val: boolean) => (
				<span className={`status-dot ${val ? 'active' : 'inactive'}`} />
			),
		},
		{
			title: '',
			key: 'actions',
			width: 120,
			align: 'right' as const,
			render: (_: unknown, rule: IMealRule, index: number) => (
				<div className="action-icons">
					<Tooltip title={t('GLOBAL.MOVE_UP')}>
						<Button
							size="small"
							type="text"
							icon={<ArrowUpOutlined />}
							disabled={index === 0}
							onClick={() => handleMoveUp(index)}
						/>
					</Tooltip>
					<Tooltip title={t('GLOBAL.MOVE_DOWN')}>
						<Button
							size="small"
							type="text"
							icon={<ArrowDownOutlined />}
							disabled={index >= rules.length - 1}
							onClick={() => handleMoveDown(index)}
						/>
					</Tooltip>
					<Tooltip title={t('GLOBAL.EDIT')}>
						<Button
							size="small"
							type="text"
							icon={<EditOutlined />}
							onClick={() => handleEdit(rule)}
						/>
					</Tooltip>
					<Tooltip title={t('GLOBAL.DELETE')}>
						<Button
							size="small"
							type="text"
							danger
							icon={<DeleteOutlined />}
							onClick={() => handleDelete(rule)}
						/>
					</Tooltip>
				</div>
			),
		},
	];

	return (
		<div className={className}>
			<div className="page-header">
				<h2>{t('MEAL_SETTINGS.RULES_TITLE')}</h2>
				<Button type="primary" onClick={handleCreate}>
					{t('MEAL_SETTINGS.ADD_RULE')}
				</Button>
			</div>

			<Spin spinning={loading}>
				<div className="table-card">
					{rules.length === 0 && !loading ? (
						<div className="empty-state">
							<p>{t('MEAL_SETTINGS.NO_RULES')}</p>
							<Button type="primary" onClick={handleCreate}>
								{t('MEAL_SETTINGS.ADD_RULE')}
							</Button>
						</div>
					) : (
						<Table
							dataSource={rules}
							columns={columns}
							rowKey="id"
							pagination={false}
							size="small"
						/>
					)}
				</div>
			</Spin>

			<DrawerMealRule
				visible={drawerVisible}
				rule={editingRule}
				userCategories={userCategories ?? []}
				onClose={() => setDrawerVisible(false)}
				onSave={handleDrawerSave}
			/>
		</div>
	);
};

export default styled(HrMealSettings)`
	.page-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 20px;

		h2 {
			font-size: 22px;
			font-weight: 700;
			color: ${colors.blue};
			margin: 0;
		}
	}

	.table-card {
		background: white;
		border-radius: 10px;
		padding: 16px 20px;

		.ant-table-thead > tr > th {
			font-size: 12px;
			font-weight: 600;
			text-transform: uppercase;
			letter-spacing: 0.3px;
			color: #8c8c8c;
			background: transparent;
			border-bottom: 2px solid #f0f0f0;
			padding: 8px 12px;
		}

		.ant-table-tbody > tr > td {
			padding: 10px 12px;
			vertical-align: middle;
		}
	}

	.rule-name-cell {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;

		.rule-name {
			font-weight: 600;
			color: #1a1a2e;
		}

		.default-tag {
			font-size: 11px;
		}
	}

	/* Active status dot */
	.status-dot {
		display: inline-block;
		width: 10px;
		height: 10px;
		border-radius: 50%;

		&.active {
			background-color: #52c41a;
			box-shadow: 0 0 0 3px rgba(82, 196, 26, 0.15);
		}

		&.inactive {
			background-color: #d9d9d9;
		}
	}

	/* Action icon buttons */
	.action-icons {
		display: flex;
		justify-content: flex-end;
		gap: 2px;

		.ant-btn {
			color: #8c8c8c;
			&:hover:not(:disabled) {
				color: ${colors.blue};
			}
		}
	}

	.empty-state {
		text-align: center;
		padding: 48px 24px;

		p {
			color: #999;
			margin-bottom: 16px;
		}
	}
`;
