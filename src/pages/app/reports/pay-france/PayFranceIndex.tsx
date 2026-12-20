import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import {
	AlertOutlined,
	CalendarOutlined,
	ExportOutlined,
	EyeOutlined,
	PlusOutlined,
	SettingOutlined,
	TeamOutlined,
} from '@ant-design/icons';
import { Button, Card, Spin, Tooltip } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import { fetchAlerts, fetchPeriods } from './api';
import PeriodStatusBadge from './components/PeriodStatusBadge';
import PayFrancePeriodCreate from './PayFrancePeriodCreate';
import { IAlertCounts, IPeriod, PeriodStatus } from './types';

interface Props {
	className?: string;
}

const METHOD_LABELS: Record<string, string> = {
	weekly: 'Hebdomadaire',
	monthly_smoothing: 'Lissage mensuel',
};

const STATUS_DOT_COLORS: Record<PeriodStatus, string> = {
	draft: '#f59e0b',
	locked: '#6b7280',
	exported: '#10b981',
};

const PayFranceIndex: React.FC<Props> = ({ className }) => {
	const history = useHistory();
	const { url } = useRouteMatch();
	const {
		state: { activeDepartmentId },
	} = useContext(AppContext);

	const [periods, setPeriods] = useState<IPeriod[]>([]);
	const [loading, setLoading] = useState(false);
	const [createModalVisible, setCreateModalVisible] = useState(false);
	const [editingPeriod, setEditingPeriod] = useState<IPeriod | null>(null);

	useEffect(() => {
		loadPeriods();
	}, [activeDepartmentId]);

	const loadPeriods = () => {
		if (!activeDepartmentId) return;
		setLoading(true);
		fetchPeriods(activeDepartmentId)
			.then(({ data }) => {
				const result = data?.periods ?? data?.data ?? data ?? [];
				setPeriods(Array.isArray(result) ? result : []);
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	};

	const currentPeriods = useMemo(
		() => periods.filter((p) => p.status === 'draft'),
		[periods],
	);

	const previousPeriods = useMemo(
		() => periods.filter((p) => p.status === 'locked' || p.status === 'exported'),
		[periods],
	);

	const activePeriod = currentPeriods.length > 0 ? currentPeriods[0] : null;

	const totalEmployees = useMemo(() => {
		return activePeriod?.worked_hours_count ?? 0;
	}, [activePeriod]);

	const categoryCount = useMemo(() => {
		if (!activePeriod?.categories) return 0;
		return activePeriod.categories.length;
	}, [activePeriod]);

	const [alertCounts, setAlertCounts] = useState<IAlertCounts | null>(null);

	useEffect(() => {
		if (!activeDepartmentId || !activePeriod) {
			setAlertCounts(null);
			return;
		}
		fetchAlerts(activeDepartmentId, activePeriod.id)
			.then(({ data }) => {
				setAlertCounts(data?.counts ?? null);
			})
			.catch(() => setAlertCounts(null));
	}, [activeDepartmentId, activePeriod?.id]);

	const lastExported = useMemo(
		() => periods.find((p) => !!p.exported_at),
		[periods],
	);

	const formatPeriodRange = (period: IPeriod) => {
		const start = moment(period.start_date);
		const end = moment(period.end_date);
		return `${start.format('DD MMM YYYY')} — ${end.format('DD MMM YYYY')}`;
	};

	const formatPeriodMonth = (period: IPeriod) => {
		return moment(period.start_date).format('MMMM YYYY');
	};

	const renderStatCards = () => (
		<div className="stat-row">
			<div className="stat-card stat-card--blue">
				<div className="stat-icon">
					<CalendarOutlined />
				</div>
				<div className="stat-content">
					<span className="stat-label">Période en cours</span>
					{activePeriod ? (
						<>
							<span className="stat-value">{formatPeriodMonth(activePeriod)}</span>
							<span className="stat-meta">
								{formatPeriodRange(activePeriod)} · {METHOD_LABELS[activePeriod.calculation_method] ?? activePeriod.calculation_method}
							</span>
						</>
					) : (
						<span className="stat-value">—</span>
					)}
				</div>
			</div>
			<div className="stat-card stat-card--green">
				<div className="stat-icon">
					<TeamOutlined />
				</div>
				<div className="stat-content">
					<span className="stat-label">Employés inclus</span>
					<span className="stat-value">{totalEmployees}</span>
					<span className="stat-meta">
						{categoryCount > 0 ? `${categoryCount} catégorie${categoryCount > 1 ? 's' : ''}` : 'Aucune catégorie'}
					</span>
				</div>
			</div>
			<div className="stat-card stat-card--amber">
				<div className="stat-icon">
					<AlertOutlined />
				</div>
				<div className="stat-content">
					<span className="stat-label">Alertes</span>
					<span className="stat-value">{alertCounts?.total ?? 0}</span>
					{alertCounts && alertCounts.total > 0 && (
						<span className="stat-meta">
							{alertCounts.critical > 0 && `${alertCounts.critical} critique${alertCounts.critical > 1 ? 's' : ''}`}
							{alertCounts.critical > 0 && alertCounts.warning > 0 && ' · '}
							{alertCounts.warning > 0 && `${alertCounts.warning} avert.`}
						</span>
					)}
				</div>
			</div>
			<div className="stat-card stat-card--violet">
				<div className="stat-icon">
					<ExportOutlined />
				</div>
				<div className="stat-content">
					<span className="stat-label">Dernier export</span>
					<span className="stat-value">
						{lastExported?.exported_at
							? moment(lastExported.exported_at).format('DD/MM/YYYY')
							: '—'}
					</span>
					{lastExported?.export_format && (
						<span className="stat-meta">{lastExported.export_format.toUpperCase()}</span>
					)}
				</div>
			</div>
		</div>
	);

	const renderPeriodCard = (period: IPeriod) => {
		const isCurrent = period.status === 'draft';
		const dotColor = STATUS_DOT_COLORS[period.status];

		return (
			<div
				key={period.id}
				className={`period-card ${isCurrent ? 'period-card--current' : ''}`}
				onClick={() => history.push(`${url}/${period.id}`)}
			>
				<div className="period-card__left">
					<span className="period-card__range">{formatPeriodRange(period)}</span>
					<div className="period-card__meta">
						<span className="period-card__dot" style={{ background: dotColor }} />
						<span>{METHOD_LABELS[period.calculation_method] ?? period.calculation_method}</span>
						{(period.worked_hours_count ?? 0) > 0 && (
							<>
								<span className="period-card__separator">·</span>
								<span>{period.worked_hours_count} employé{(period.worked_hours_count ?? 0) !== 1 ? 's' : ''}</span>
							</>
						)}
						{period.categories && period.categories.length > 0 && (
							<>
								<span className="period-card__separator">·</span>
								<span>{period.categories.length} catégorie{period.categories.length > 1 ? 's' : ''}</span>
							</>
						)}
						{period.exported_at && (
							<>
								<span className="period-card__separator">·</span>
								<span>Exporté le {moment(period.exported_at).format('DD/MM/YYYY')}</span>
							</>
						)}
					</div>
				</div>
				<div className="period-card__right">
					<PeriodStatusBadge status={period.status} />
					{period.status === 'draft' && (
						<Tooltip title="Modifier la période">
							<Button
								size="small"
								type="link"
								icon={<SettingOutlined />}
								onClick={(e) => {
									e.stopPropagation();
									setEditingPeriod(period);
								}}
							/>
						</Tooltip>
					)}
					<Tooltip title="Voir le détail">
						<Button
							size="small"
							type="link"
							icon={<EyeOutlined />}
							onClick={(e) => {
								e.stopPropagation();
								history.push(`${url}/${period.id}`);
							}}
						/>
					</Tooltip>
				</div>
			</div>
		);
	};

	return (
		<div className={className}>
			<div className="header">
				<div className="header__title-block">
					<h2>Rapports de paie</h2>
					<p className="header__subtitle">
						Gérez vos périodes de paie et exportez les données pour votre logiciel de paie.
					</p>
				</div>
				<Button
					type="primary"
					icon={<PlusOutlined />}
					onClick={() => setCreateModalVisible(true)}
				>
					Nouvelle période
				</Button>
			</div>

			{renderStatCards()}

			<Spin spinning={loading}>
				{currentPeriods.length > 0 && (
					<div className="period-section">
						<span className="period-section__label">EN COURS</span>
						{currentPeriods.map(renderPeriodCard)}
					</div>
				)}

				{previousPeriods.length > 0 && (
					<div className="period-section">
						<span className="period-section__label">PÉRIODES PRÉCÉDENTES</span>
						{previousPeriods.map(renderPeriodCard)}
					</div>
				)}

				{periods.length === 0 && !loading && (
					<Card>
						<div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }}>
							Aucune période de paie. Créez votre première période pour commencer.
						</div>
					</Card>
				)}
			</Spin>

			<PayFrancePeriodCreate
				visible={createModalVisible || !!editingPeriod}
				period={editingPeriod}
				onClose={() => {
					setCreateModalVisible(false);
					setEditingPeriod(null);
				}}
				onCreated={() => {
					setCreateModalVisible(false);
					setEditingPeriod(null);
					loadPeriods();
				}}
			/>
		</div>
	);
};

export default styled(PayFranceIndex)`
	padding: 20px;

	.header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		margin-bottom: 28px;

		&__title-block {
			h2 {
				margin: 0 0 4px 0;
				font-size: 22px;
				font-weight: 700;
				color: ${colors.blue};
			}
		}

		&__subtitle {
			margin: 0;
			font-size: 14px;
			color: ${colors.grey};
		}
	}

	.stat-row {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 16px;
		margin-bottom: 32px;

		@media (max-width: 1024px) {
			grid-template-columns: repeat(2, 1fr);
		}

		@media (max-width: 576px) {
			grid-template-columns: 1fr;
		}
	}

	.stat-card {
		display: flex;
		align-items: flex-start;
		gap: 14px;
		padding: 18px 20px;
		border-radius: 12px;
		border: 1px solid #e5e7eb;
		transition: box-shadow 0.2s, transform 0.2s;

		&:hover {
			transform: translateY(-1px);
			box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
		}

		.stat-icon {
			width: 42px;
			height: 42px;
			border-radius: 10px;
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 19px;
			flex-shrink: 0;
		}

		.stat-content {
			display: flex;
			flex-direction: column;
			min-width: 0;
		}

		.stat-label {
			font-size: 11px;
			text-transform: uppercase;
			letter-spacing: 0.6px;
			font-weight: 600;
			margin-bottom: 4px;
		}

		.stat-value {
			font-size: 22px;
			font-weight: 700;
			line-height: 1.2;
			color: #1f2937;
		}

		.stat-meta {
			font-size: 12px;
			color: #6b7280;
			margin-top: 3px;
		}

		&--blue {
			background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
			border-color: #bfdbfe;

			.stat-icon {
				background: #2563eb;
				color: #fff;
			}

			.stat-label {
				color: #3b82f6;
			}
		}

		&--green {
			background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
			border-color: #bbf7d0;

			.stat-icon {
				background: #16a34a;
				color: #fff;
			}

			.stat-label {
				color: #16a34a;
			}
		}

		&--amber {
			background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
			border-color: #fde68a;

			.stat-icon {
				background: #d97706;
				color: #fff;
			}

			.stat-label {
				color: #b45309;
			}
		}

		&--violet {
			background: linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%);
			border-color: #ddd6fe;

			.stat-icon {
				background: #7c3aed;
				color: #fff;
			}

			.stat-label {
				color: #7c3aed;
			}
		}
	}

	.period-section {
		margin-bottom: 24px;

		&__label {
			display: block;
			font-size: 11px;
			font-weight: 600;
			color: ${colors.grey};
			text-transform: uppercase;
			letter-spacing: 1px;
			margin-bottom: 12px;
		}
	}

	.period-card {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 16px 20px;
		background: #fff;
		border: 1px solid #e8e8e8;
		border-radius: 6px;
		margin-bottom: 8px;
		cursor: pointer;
		transition: border-color 0.2s ease, box-shadow 0.2s ease;

		&:hover {
			border-color: #2563eb;
			box-shadow: 0 1px 4px rgba(37, 99, 235, 0.1);
		}

		&--current {
			border-left: 3px solid #2563eb;
			background: #f0f7ff;
		}

		&__left {
			display: flex;
			flex-direction: column;
			gap: 4px;
			min-width: 0;
		}

		&__range {
			font-size: 15px;
			font-weight: 600;
			color: ${colors.blue};
		}

		&__meta {
			display: flex;
			align-items: center;
			gap: 6px;
			font-size: 13px;
			color: ${colors.grey};
			flex-wrap: wrap;
		}

		&__dot {
			display: inline-block;
			width: 8px;
			height: 8px;
			border-radius: 50%;
			flex-shrink: 0;
		}

		&__separator {
			color: #ccc;
		}

		&__right {
			display: flex;
			align-items: center;
			gap: 8px;
			flex-shrink: 0;
		}
	}
`;
