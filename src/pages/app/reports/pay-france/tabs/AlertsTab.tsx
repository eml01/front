import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { CheckCircleOutlined, ExclamationCircleOutlined, InfoCircleOutlined, ReloadOutlined, SwapOutlined, WarningOutlined } from '@ant-design/icons';
import { Button, Collapse, Drawer, Empty, message, Spin, Tag, Tooltip } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { acknowledgeAlert, fetchAlertDetail, fetchAlerts, generateAlerts } from '../api';
import { AlertLevel, IAlert, IAlertCounts, IAlertDetail, IPeriod } from '../types';
import AlertDrawerContent from './AlertDrawerContent';

const { Panel } = Collapse;

interface Props {
	className?: string;
	period: IPeriod;
	onCountsChange?: (counts: IAlertCounts | null) => void;
}

const SEVERITY_COLORS: Record<AlertLevel, string> = {
	critical: 'red',
	warning: 'orange',
	info: 'blue',
};

const SEVERITY_LABELS: Record<AlertLevel, string> = {
	critical: 'Critique',
	warning: 'Attention',
	info: 'Info',
};

interface IRuleGroup {
	rule_code: string;
	rule_label: string;
	article_code: string | null;
	source: string;
	alerts: IAlert[];
}

const AlertsTab: React.FC<Props> = ({ className, period, onCountsChange }) => {
	const {
		state: { activeDepartmentId, activeSection },
	} = useContext(AppContext);

	const [alerts, setAlerts] = useState<IAlert[]>([]);
	const [counts, setCounts] = useState<IAlertCounts | null>(null);
	const [loading, setLoading] = useState(true);
	const [generating, setGenerating] = useState(false);
	const [activeKeys, setActiveKeys] = useState<string[]>([]);
	const [filterLevel, setFilterLevel] = useState<AlertLevel | null>(null);

	// Detail drawer
	const [drawerVisible, setDrawerVisible] = useState(false);
	const [detailLoading, setDetailLoading] = useState(false);
	const [alertDetail, setAlertDetail] = useState<IAlertDetail | null>(null);
	const [ackComment, setAckComment] = useState('');
	const [acknowledging, setAcknowledging] = useState(false);

	const loadAlerts = () => {
		if (!activeDepartmentId) return;
		setLoading(true);
		fetchAlerts(activeDepartmentId, period.id)
			.then(({ data }) => {
				const list = data?.alerts ?? [];
				setAlerts(list);
				const c = data?.counts ?? null;
				setCounts(c);
				onCountsChange?.(c);

				// Auto-open panels that have alerts
				const groups = buildRuleGroups(list);
				setActiveKeys(groups.filter((g) => g.alerts.length > 0).map((g) => g.rule_code));
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	};

	useEffect(() => {
		loadAlerts();
	}, [activeDepartmentId, activeSection, period.id]);

	const handleGenerate = () => {
		if (!activeDepartmentId) return;
		setGenerating(true);
		generateAlerts(activeDepartmentId, period.id)
			.then(() => {
				message.success('Alertes générées');
				loadAlerts();
			})
			.catch(handleError)
			.finally(() => setGenerating(false));
	};

	const handleInlineAck = (alertId: number, e: React.MouseEvent) => {
		e.stopPropagation();
		if (!activeDepartmentId) return;
		acknowledgeAlert(activeDepartmentId, alertId)
			.then(() => {
				message.success('Alerte acquittée');
				loadAlerts();
			})
			.catch(handleError);
	};

	const openDetail = (alert: IAlert) => {
		if (!activeDepartmentId) return;
		setDrawerVisible(true);
		setDetailLoading(true);
		setAlertDetail(null);
		setAckComment('');
		fetchAlertDetail(activeDepartmentId, alert.id)
			.then(({ data }) => {
				setAlertDetail(data?.alert ?? null);
			})
			.catch(handleError)
			.finally(() => setDetailLoading(false));
	};

	const handleAcknowledge = () => {
		if (!activeDepartmentId || !alertDetail) return;
		setAcknowledging(true);
		acknowledgeAlert(activeDepartmentId, alertDetail.id, ackComment)
			.then(() => {
				message.success('Alerte acquittée');
				setDrawerVisible(false);
				loadAlerts();
			})
			.catch(handleError)
			.finally(() => setAcknowledging(false));
	};

	const buildRuleGroups = (list: IAlert[]): IRuleGroup[] => {
		const map = new Map<string, IRuleGroup>();
		for (const a of list) {
			const existing = map.get(a.rule_code);
			if (existing) {
				existing.alerts.push(a);
			} else {
				map.set(a.rule_code, {
					rule_code: a.rule_code,
					rule_label: a.rule_label,
					article_code: a.article_code,
					source: a.source,
					alerts: [a],
				});
			}
		}
		return Array.from(map.values());
	};

	const ruleGroups = useMemo(() => buildRuleGroups(alerts), [alerts]);

	const filteredGroups = useMemo((): IRuleGroup[] => {
		if (!filterLevel) return ruleGroups;
		return ruleGroups
			.map((g) => ({ ...g, alerts: g.alerts.filter((a) => a.level === filterLevel) }))
			.filter((g) => g.alerts.length > 0);
	}, [ruleGroups, filterLevel]);

	const handleFilterChange = (level: AlertLevel | null) => {
		setFilterLevel(level);
		// Auto-open all panels that have alerts after filtering
		const groups = level
			? ruleGroups
				.map((g) => ({ ...g, alerts: g.alerts.filter((a) => a.level === level) }))
				.filter((g) => g.alerts.length > 0)
			: ruleGroups.filter((g) => g.alerts.length > 0);
		setActiveKeys(groups.map((g) => g.rule_code));
	};

	const formatValue = (value: number): string => `${value.toFixed(1)}h`;

	const renderAlertRow = (alert: IAlert) => {
		const sevColor = SEVERITY_COLORS[alert.level] ?? 'default';
		const sevLabel = SEVERITY_LABELS[alert.level] ?? alert.level;

		return (
			<div key={alert.id} className="alert-row" onClick={() => openDetail(alert)}>
				<div className="alert-row-left">
					<Tag color={sevColor} className="severity-tag">{sevLabel}</Tag>
					<strong className="employee-name">{alert.employee_name}</strong>
					<span className="alert-message">
						— {alert.rule_label} : {formatValue(alert.actual_value)} (seuil {formatValue(alert.threshold_value)})
					</span>
					{alert.context && (
						<span className="alert-context">| {alert.context}</span>
					)}
					{alert.source === 'convention' && (
						<Tag color="purple" className="conv-tag">Conv.</Tag>
					)}
				</div>
				<div className="alert-row-right">
					{alert.is_acknowledged ? (
						<Tooltip title={`Acquitté le ${moment(alert.acknowledged_at).format('DD/MM HH:mm')}`}>
							<Tag color="green" icon={<CheckCircleOutlined />}>Acquitté</Tag>
						</Tooltip>
					) : (
						<Button size="small" onClick={(e) => handleInlineAck(alert.id, e)}>
							Acquitter
						</Button>
					)}
				</div>
			</div>
		);
	};

	const getPanelHeader = (group: IRuleGroup): string => {
		let header = group.rule_label;
		if (group.article_code) {
			header += ` (${group.article_code})`;
		}
		header += ` (${group.alerts.length})`;
		return header;
	};

	return (
		<div className={className}>
			<div className="alerts-header">
				<h3>Alertes et Garde-fous</h3>
				<Button
					icon={<ReloadOutlined />}
					onClick={handleGenerate}
					loading={generating}
					size="small"
				>
					Régénérer
				</Button>
			</div>

			{/* Filter chips */}
			{counts && counts.total > 0 && (
				<div className="filter-bar">
					<button
						className={`filter-chip${filterLevel === null ? ' active' : ''}`}
						onClick={() => handleFilterChange(null)}
					>
						Toutes
						<span className="chip-count">{counts.total}</span>
					</button>
					{counts.critical > 0 && (
						<button
							className={`filter-chip filter-critical${filterLevel === 'critical' ? ' active' : ''}`}
							onClick={() => handleFilterChange('critical')}
						>
							<ExclamationCircleOutlined />
							Critiques
							<span className="chip-count">{counts.critical}</span>
						</button>
					)}
					{counts.warning > 0 && (
						<button
							className={`filter-chip filter-warning${filterLevel === 'warning' ? ' active' : ''}`}
							onClick={() => handleFilterChange('warning')}
						>
							<WarningOutlined />
							Attention
							<span className="chip-count">{counts.warning}</span>
						</button>
					)}
					{counts.info > 0 && (
						<button
							className={`filter-chip filter-info${filterLevel === 'info' ? ' active' : ''}`}
							onClick={() => handleFilterChange('info')}
						>
							<InfoCircleOutlined />
							Info
							<span className="chip-count">{counts.info}</span>
						</button>
					)}
				</div>
			)}

			<Spin spinning={loading}>
				{alerts.length === 0 && !loading ? (
					<Empty
						description="Aucune alerte — Cliquez sur Régénérer pour vérifier la conformité"
						image={Empty.PRESENTED_IMAGE_SIMPLE}
					/>
				) : filteredGroups.length === 0 && !loading ? (
					<Empty
						description="Aucune alerte pour ce filtre"
						image={Empty.PRESENTED_IMAGE_SIMPLE}
					/>
				) : (
					<Collapse
						activeKey={activeKeys}
						onChange={(keys) => setActiveKeys(keys as string[])}
					>
						{filteredGroups.map((group) => (
							<Panel
								header={getPanelHeader(group)}
								key={group.rule_code}
								extra={
									group.source === 'convention' ? (
										<Tag color="purple" icon={<SwapOutlined />} style={{ marginRight: 0 }}>Convention</Tag>
									) : undefined
								}
							>
								{group.alerts.length > 0 ? (
									group.alerts.map(renderAlertRow)
								) : (
									<Empty
										image={Empty.PRESENTED_IMAGE_SIMPLE}
										description="Aucune alerte dans cette catégorie"
									/>
								)}
							</Panel>
						))}
					</Collapse>
				)}
			</Spin>

			{/* Detail drawer */}
			<Drawer
				title="Détail de l'alerte"
				visible={drawerVisible}
				onClose={() => setDrawerVisible(false)}
				width={480}
			>
				<Spin spinning={detailLoading}>
					{alertDetail && (
						<AlertDrawerContent alertDetail={alertDetail} ackComment={ackComment} setAckComment={setAckComment} acknowledging={acknowledging} onAcknowledge={handleAcknowledge} />
					)}
				</Spin>
			</Drawer>
		</div>
	);
};

export default styled(AlertsTab)`
	.alerts-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 16px;

		h3 {
			margin: 0;
		}
	}

	/* Filter bar */
	.filter-bar {
		display: flex;
		gap: 8px;
		margin-bottom: 16px;
		flex-wrap: wrap;
	}

	.filter-chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 6px 14px;
		border-radius: 20px;
		border: 1px solid #d9d9d9;
		background: #fff;
		font-size: 13px;
		font-weight: 500;
		color: #595959;
		cursor: pointer;
		transition: all 0.2s;
		outline: none;

		&:hover {
			border-color: #aaa;
			background: #fafafa;
		}

		&.active {
			border-color: ${colors.blue};
			background: ${colors.blue};
			color: #fff;
		}

		.chip-count {
			font-size: 11px;
			font-weight: 700;
			padding: 1px 7px;
			border-radius: 10px;
			background: rgba(0, 0, 0, 0.06);
		}

		&.active .chip-count {
			background: rgba(255, 255, 255, 0.25);
		}
	}

	.filter-critical {
		color: #dc2626;
		border-color: #fecaca;

		&:hover {
			background: #fef2f2;
		}

		&.active {
			background: #dc2626;
			border-color: #dc2626;
			color: #fff;
		}
	}

	.filter-warning {
		color: #d97706;
		border-color: #fde68a;

		&:hover {
			background: #fffbeb;
		}

		&.active {
			background: #d97706;
			border-color: #d97706;
			color: #fff;
		}
	}

	.filter-info {
		color: #2563eb;
		border-color: #bfdbfe;

		&:hover {
			background: #eff6ff;
		}

		&.active {
			background: #2563eb;
			border-color: #2563eb;
			color: #fff;
		}
	}

	/* Collapse overrides */
	.ant-collapse {
		background: #fff;
		border-radius: 8px;

		> .ant-collapse-item {
			border-bottom: 1px solid #f0f0f0;

			&:last-child {
				border-bottom: none;
			}

			> .ant-collapse-header {
				font-weight: 600;
				font-size: 14px;
				padding: 14px 16px;
			}
		}
	}

	/* Alert rows inside panels */
	.alert-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 8px 0;
		border-bottom: 1px solid #f0f0f0;
		cursor: pointer;
		flex-wrap: wrap;
		gap: 8px;

		&:last-child {
			border-bottom: none;
		}

		&:hover {
			background: #fafafa;
		}
	}

	.alert-row-left {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		min-width: 0;
	}

	.severity-tag {
		flex-shrink: 0;
	}

	.employee-name {
		font-size: 13px;
		color: #262626;
		white-space: nowrap;
	}

	.alert-message {
		color: rgba(0, 0, 0, 0.65);
		font-size: 13px;
	}

	.alert-context {
		color: rgba(0, 0, 0, 0.45);
		font-size: 13px;
	}

	.conv-tag {
		font-size: 10px;
		line-height: 1;
		padding: 1px 4px;
		border-radius: 3px;
	}

	.alert-row-right {
		flex-shrink: 0;
	}
`;
