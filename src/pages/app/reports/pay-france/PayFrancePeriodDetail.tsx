import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { showPayrollError } from './components/PayrollError';
import { InfoCircleOutlined, LockOutlined, UnlockOutlined } from '@ant-design/icons';
import { Button, message, Modal, Select, Spin, Tooltip } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Redirect, Route, Switch, useHistory, useParams, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import { calculatePeriod, fetchPeriod, lockPeriod, unlockPeriod } from './api';
import AlertBanner from './components/AlertBanner';
import ExportDropdown from './components/ExportDropdown';
import AbsencesTab from './tabs/AbsencesTab';
import PaidLeaveTab from './tabs/PaidLeaveTab';
import RestTab from './tabs/RestTab';
import AlertsTab from './tabs/AlertsTab';
import BonusesTab from './tabs/BonusesTab';
import MealsTab from './tabs/MealsTab';
import ExportsTab from './tabs/ExportsTab';
import SummaryTab from './tabs/SummaryTab';
import WorkedHoursTab from './tabs/WorkedHoursTab';
import { getEmployeeName, IAlertCounts, IPeriod } from './types';
import { EmployeeSearchContext } from './hooks';

interface Props {
	className?: string;
}

const METHOD_LABELS: Record<string, string> = {
	weekly: 'Hebdomadaire',
	monthly_smoothing: 'Lissage mensuel',
};

const BASE_LABELS: Record<string, string> = {
	planning: 'Planning',
	clocking: 'Pointage',
};

const PayFrancePeriodDetail: React.FC<Props> = ({ className }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const history = useHistory();
	const { id } = useParams<{ id: string }>();
	const { path, url } = useRouteMatch();
	const {
		state: { activeDepartmentId, activeSection, sections },
		dispatch,
	} = useContext(AppContext);

	const [period, setPeriod] = useState<IPeriod | null>(null);
	const [loading, setLoading] = useState(true);
	const [calculating, setCalculating] = useState(false);
	const [actionLoading, setActionLoading] = useState(false);
	const [alertCounts, setAlertCounts] = useState<IAlertCounts | null>(null);
	// One name for the whole report: a search typed in the hours follows the reader into the
	// absences and the leave, instead of being retyped at each tab.
	const [employeeSearch, setEmployeeSearch] = useState('');
	const employeeSearchStore = useMemo(
		() => ({ term: employeeSearch, setTerm: setEmployeeSearch }),
		[employeeSearch],
	);
	// Set by the establishment: its sections are separate places of work, or only workstations.
	const [splitBySection, setSplitBySection] = useState(false);
	// Bumped when an export finishes, so its row appears without a reload.
	const [exportsToken, setExportsToken] = useState(0);

	// A selected section is read as its own store: the report only counts what happened there.
	const selectedSectionName = splitBySection
		? sections.find((section) => String(section.id) === String(activeSection))?.name
		: undefined;
	// With a single section the header has already chosen it: there is nothing to pick.
	const hasSections = sections.length > 1;

	const loadPeriod = () => {
		if (!activeDepartmentId || !id) return;
		setLoading(true);
		fetchPeriod(activeDepartmentId, Number(id))
			.then(({ data }) => {
				const p: IPeriod = data?.period ?? data;
				setPeriod(p);
				setSplitBySection(Boolean(data?.split_by_section));

				// Auto-calculate for draft periods (hours, absences, etc.)
				if (p.status === 'draft') {
					setCalculating(true);
					calculatePeriod(activeDepartmentId, Number(id))
						.then(() => fetchPeriod(activeDepartmentId, Number(id)))
						.then(({ data: refreshed }) => {
							setPeriod(refreshed?.period ?? refreshed);
						})
						.catch((e) => showPayrollError(e, "Calcul du rapport impossible"))
						.finally(() => setCalculating(false));
				}
			})
			.catch((e) => showPayrollError(e, "Chargement du rapport impossible"))
			.finally(() => setLoading(false));
	};

	useEffect(() => {
		loadPeriod();
		// Switching store re-reads the report as that store.
	}, [activeDepartmentId, activeSection, id]);

	const handleLock = () => {
		if (!activeDepartmentId || !id) return;
		Modal.confirm({
			title: 'Verrouiller la période ?',
			content: 'Une période verrouillée ne peut plus être modifiée.',
			okText: t('GLOBAL.CONFIRM'),
			cancelText: t('GLOBAL.CANCEL'),
			onOk: () => {
				setActionLoading(true);
				lockPeriod(activeDepartmentId, Number(id))
					.then(() => {
						message.success('Période verrouillée');
						loadPeriod();
					})
					.catch((e) => showPayrollError(e, "Verrouillage de la période impossible"))
					.finally(() => setActionLoading(false));
			},
		});
	};

	const handleUnlock = () => {
		if (!activeDepartmentId || !id) return;
		setActionLoading(true);
		unlockPeriod(activeDepartmentId, Number(id))
			.then(() => {
				message.success('Période déverrouillée');
				loadPeriod();
			})
			.catch((e) => showPayrollError(e, "Réouverture de la période impossible"))
			.finally(() => setActionLoading(false));
	};

	// Compute tab counts from period data
	const workedHoursCount = period?.worked_hours?.length ?? 0;
	const absencesCount = period?.absences?.length ?? 0;
	const bonusesCount = period?.bonuses?.length ?? 0;
	const mealsCount = period?.employee_meals?.length ?? 0;

	// Compute meta info
	const periodMeta = useMemo(() => {
		if (!period) return null;
		const start = moment(period.start_date);
		const end = moment(period.end_date);

		// Count business days (Mon-Fri)
		let businessDays = 0;
		const cursor = start.clone();
		while (cursor.isSameOrBefore(end, 'day')) {
			const dow = cursor.isoWeekday();
			if (dow <= 5) businessDays++;
			cursor.add(1, 'day');
		}

		// Holidays in period
		const holidays = period.holidays ?? [];
		const holidayLabel = holidays.length === 1
			? `${holidays.length} (${holidays[0].name})`
			: `${holidays.length}`;

		return {
			startFormatted: start.format('DD/MM/YYYY'),
			endFormatted: end.format('DD/MM/YYYY'),
			businessDays,
			holidayCount: holidays.length,
			holidayLabel,
		};
	}, [period]);

	// Who an export can be narrowed to: the report as it is read, so a store chosen in the
	// header offers its own salariés.
	const exportRecipients = useMemo(
		() =>
			(period?.worked_hours ?? [])
				.map((row) => ({
					id: row.employee_id,
					name: getEmployeeName(row.employee, period?.start_date, period?.end_date).fullName,
				}))
				.sort((a, b) => a.name.localeCompare(b.name, 'fr')),
		[period],
	);

	// Title: month name capitalized + year
	const periodTitle = useMemo(() => {
		if (!period) return '';
		const m = moment(period.start_date);
		const monthName = m.format('MMMM YYYY');
		return monthName.charAt(0).toUpperCase() + monthName.slice(1);
	}, [period]);

	// Subtitle: method / base / categories
	const periodSubtitle = useMemo(() => {
		if (!period) return '';
		const parts: string[] = [];
		parts.push(METHOD_LABELS[period.calculation_method] ?? period.calculation_method);
		parts.push(BASE_LABELS[period.calculation_base] ?? period.calculation_base);
		const catNames = (period.categories ?? [])
			.map((c) => c.user_category?.name)
			.filter(Boolean);
		if (catNames.length > 0) {
			parts.push(catNames.join(', '));
		}
		return parts.join(' / ');
	}, [period]);

	// Explains how missing hours vs overtime are computed, since "Lissage mensuel"
	// leads clients to expect weekly peaks to be netted against the monthly total.
	// Missing hours use the monthly total; overtime stays weekly (legal 35h/week
	// trigger, art. L3121-28), so an employee can legitimately show both at once.
	const methodHint = useMemo(() => {
		if (!period) return '';
		if (period.calculation_method === 'monthly_smoothing') {
			return "Lissage mensuel : les heures manquantes sont calculées sur le total du mois (contrat mensuel moins heures pointées), tandis que les heures supplémentaires se déclenchent à la semaine, dès qu'une semaine dépasse le seuil hebdomadaire (art. L3121-28), indépendamment du total mensuel. Un même salarié peut donc avoir à la fois des heures manquantes et des heures supplémentaires.";
		}
		return 'Heures normales, manquantes et supplémentaires calculées à la semaine.';
	}, [period]);

	// Navigate back to periods list
	const goBack = () => {
		const periodsUrl = url.replace(/\/\d+$/, '').replace(/\/\d+\/.*$/, '');
		history.push(periodsUrl);
	};

	if (loading) {
		return (
			<div className={className} style={{ textAlign: 'center', padding: 60 }}>
				<Spin size="large" />
			</div>
		);
	}

	if (!period) return null;

	const isLocked = period.status === 'locked';
	const isDraft = period.status === 'draft';

	return (
		<div className={className}>
			{/* Back link */}
			<div className="back-link" onClick={goBack}>
				&larr; Retour aux périodes
			</div>

			{/* Header row */}
			<div className="period-header">
				<div className="period-header-left">
					<h1 className="period-title">{periodTitle}</h1>
					<p className="period-subtitle">
						{periodSubtitle}
						<Tooltip title={methodHint}>
							<InfoCircleOutlined className="period-subtitle-info" />
						</Tooltip>
					</p>
				</div>
				<div className="period-actions">
					{/* The header's selector, brought to the report: both hold the same section, so
					    the one the reader picks here is the one the rest of the app shows. */}
					{splitBySection && hasSections && (
						<Select
							className="section-select"
							value={activeSection ? String(activeSection) : ''}
							onChange={(value: string) => dispatch({ type: 'SET_ACTIVE_SECTION', payload: value || undefined })}
							disabled={calculating}
							dropdownMatchSelectWidth={false}
							options={[
								{ value: '', label: 'Toutes les sections' },
								...sections.map((section) => ({ value: String(section.id), label: section.name })),
							]}
						/>
					)}
					{isDraft && (
						<Button
							icon={<LockOutlined />}
							onClick={handleLock}
							loading={actionLoading}
						>
							Verrouiller
						</Button>
					)}
					{isLocked && (
						<Button
							icon={<UnlockOutlined />}
							onClick={handleUnlock}
							loading={actionLoading}
						>
							Déverrouiller
						</Button>
					)}
					<ExportDropdown
						periodId={Number(id)}
						periodStartDate={period?.start_date}
						splitBySection={splitBySection}
						employees={exportRecipients}
						onFinished={() => setExportsToken((token) => token + 1)}
					/>
				</div>
			</div>

			{/* Report meta bar */}
			{periodMeta && (
				<div className="meta-bar">
					<div className="meta-item">
						<span className="meta-label">Période :</span>
						<span className="meta-value">{periodMeta.startFormatted} - {periodMeta.endFormatted}</span>
					</div>
					<div className="meta-item">
						<span className="meta-label">Jours ouvrables :</span>
						<span className="meta-value">{periodMeta.businessDays}</span>
					</div>
					<div className="meta-item">
						<span className="meta-label">Jours fériés :</span>
						<span className="meta-value">{periodMeta.holidayLabel}</span>
					</div>
					<div className="meta-item">
						<span className="meta-label">Employés :</span>
						<span className="meta-value">{workedHoursCount}</span>
					</div>
				</div>
			)}

			{/* The header still offers its sections, and a reader picking one expects the report
			    to follow. Say that it does not, and where to change that. */}
			{!splitBySection && hasSections && (
				<p className="section-hint">
					<InfoCircleOutlined /> Ce rapport couvre tout l’établissement. Vos sections sont des magasins ?
					Activez{' '}
					<Link to="/app/settings/hr/payroll-reports">« Découper les rapports par section »</Link> pour lire
					et exporter chacune séparément.
				</p>
			)}

			{selectedSectionName && (
				<div className="store-banner">
					<span className="store-name">
						Magasin : {selectedSectionName}
					</span>
					<span className="store-hint">
						Heures, absences, primes, repas et exports sont limités à ce magasin. Les compteurs de congés et de
						repos restent ceux du salarié et couvrent toute son activité.
					</span>
				</div>
			)}

			{/* Free comment, carried over to the exported report */}
			{period?.notes && (
				<div className="period-notes">
					<span className="period-notes-label">Commentaire :</span>
					<span className="period-notes-value">{period.notes}</span>
				</div>
			)}

			{/* Auto-calculation message */}
			{calculating && (
				<div className="calculating-banner">
					<Spin size="small" />
					<span>Calcul en cours, veuillez patienter...</span>
				</div>
			)}

			{/* Alert banner */}
			<AlertBanner
				counts={alertCounts}
				onClick={() => history.push(`${url}/alerts`)}
			/>

			{/* Card container with tabs + content */}
			<div className="card-container" style={calculating ? { opacity: 0.4, pointerEvents: 'none' } : undefined}>
				<div className="tab-nav">
					<NavLink to={`${url}/hours`} activeClassName="active" className="tab-link">
						Heures travaillées
						{workedHoursCount > 0 && <span className="tab-badge">{workedHoursCount}</span>}
					</NavLink>
					<NavLink to={`${url}/leave`} activeClassName="active" className="tab-link">Congés payés</NavLink>
					<NavLink to={`${url}/rest`} activeClassName="active" className="tab-link">Repos</NavLink>
					<NavLink to={`${url}/absences`} activeClassName="active" className="tab-link">
						Absences
						{absencesCount > 0 && <span className="tab-badge">{absencesCount}</span>}
					</NavLink>
					<NavLink to={`${url}/bonuses`} activeClassName="active" className="tab-link">
						Primes
						{bonusesCount > 0 && <span className="tab-badge">{bonusesCount}</span>}
					</NavLink>
					<NavLink to={`${url}/meals`} activeClassName="active" className="tab-link">
						Repas
						{mealsCount > 0 && <span className="tab-badge">{mealsCount}</span>}
					</NavLink>
					<NavLink to={`${url}/alerts`} activeClassName="active" className="tab-link">
						Alertes
						{alertCounts && alertCounts.total > 0 && (
							<span className={`tab-badge ${alertCounts.critical > 0 ? 'tab-badge-danger' : ''}`}>
								{alertCounts.total}
							</span>
						)}
					</NavLink>
					<NavLink to={`${url}/summary`} activeClassName="active" className="tab-link">
						Récapitulatif
					</NavLink>
					<NavLink to={`${url}/exports`} activeClassName="active" className="tab-link">
						Exports
					</NavLink>
				</div>

				<div className="tab-content">
					<EmployeeSearchContext.Provider value={employeeSearchStore}>
					<Switch>
						<Route exact path={`${path}`}>
							<Redirect to={`${url}/hours`} />
						</Route>
						<Route path={`${path}/hours`}>
							<WorkedHoursTab period={period} refresh={loadPeriod} />
						</Route>
						<Route path={`${path}/leave`}><PaidLeaveTab period={period} calculating={calculating} /></Route>
						<Route path={`${path}/rest`}><RestTab period={period} calculating={calculating} /></Route>
						<Route path={`${path}/absences`}>
							<AbsencesTab period={period} />
						</Route>
						<Route path={`${path}/bonuses`}>
							<BonusesTab period={period} refresh={loadPeriod} />
						</Route>
						<Route path={`${path}/meals`}>
							<MealsTab period={period} refresh={loadPeriod} />
						</Route>
						<Route path={`${path}/alerts`}>
							<AlertsTab period={period} onCountsChange={setAlertCounts} />
						</Route>
						<Route path={`${path}/summary`}>
							<SummaryTab period={period} />
						</Route>
						<Route path={`${path}/exports`}>
							<ExportsTab period={period} refreshToken={exportsToken} />
						</Route>
					</Switch>
					</EmployeeSearchContext.Provider>
				</div>
			</div>
		</div>
	);
};

export default styled(PayFrancePeriodDetail)`
	padding: 20px;

	.back-link {
		display: inline-block;
		color: #999;
		font-size: 13px;
		cursor: pointer;
		margin-bottom: 12px;
		transition: color 0.2s;

		&:hover {
			color: ${colors.blue};
		}
	}

	.period-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		margin-bottom: 20px;
		flex-wrap: wrap;
		gap: 12px;

		.period-header-left {
			.period-title {
				font-size: 24px;
				font-weight: 700;
				margin: 0 0 2px 0;
				color: #1f2937;
				line-height: 1.3;
			}

			.period-subtitle {
				margin: 0;
				font-size: 13px;
				color: #999;

				.period-subtitle-info {
					margin-left: 6px;
					cursor: help;
				}
			}
		}

		.period-actions {
			display: flex;
			gap: 8px;
			flex-wrap: wrap;
			align-items: center;

			.section-select {
				min-width: 200px;
			}
		}
	}

	.section-hint {
		margin: -8px 0 20px;
		font-size: 12px;
		color: #6b7280;
	}

	.store-banner {
		display: flex;
		flex-direction: column;
		gap: 2px;
		background: #eff6ff;
		border: 1px solid #bfdbfe;
		border-radius: 8px;
		padding: 10px 20px;
		margin-bottom: 20px;

		.store-name {
			font-weight: 600;
			color: #1e3a5f;
			font-size: 13px;
		}

		.store-hint {
			font-size: 11px;
			color: #6b7280;
		}
	}

	.period-notes {
		background: #fffbe6;
		border: 1px solid #ffe58f;
		border-radius: 8px;
		padding: 10px 20px;
		margin-bottom: 20px;
		font-size: 13px;
		white-space: pre-wrap;

		.period-notes-label {
			font-weight: 600;
			margin-right: 8px;
			color: #874d00;
		}

		.period-notes-value {
			color: #613400;
		}
	}

	.meta-bar {
		display: flex;
		align-items: center;
		gap: 24px;
		background: #f7f8fa;
		border-radius: 8px;
		padding: 12px 20px;
		margin-bottom: 20px;
		flex-wrap: wrap;

		.meta-item {
			display: flex;
			align-items: center;
			gap: 6px;
			font-size: 13px;

			.meta-label {
				color: #999;
			}

			.meta-value {
				color: ${colors.blue};
				font-weight: 600;
			}
		}
	}

	.calculating-banner {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 12px 20px;
		background: #eff6ff;
		border: 1px solid #bfdbfe;
		border-radius: 8px;
		margin-bottom: 16px;
		font-size: 14px;
		color: #2563eb;
		font-weight: 500;
	}

	.card-container {
		background: #fff;
		border: 1px solid #f0f0f0;
		border-radius: 8px;
		overflow: hidden;

		.tab-nav {
			display: flex;
			gap: 0;
			border-bottom: 1px solid #f0f0f0;
			padding: 0 20px;
			background: #fff;

			.tab-link {
				display: inline-flex;
				align-items: center;
				gap: 6px;
				padding: 14px 16px;
				color: #999;
				font-weight: 500;
				font-size: 14px;
				text-decoration: none;
				border-bottom: 2px solid transparent;
				margin-bottom: -1px;
				transition: all 0.2s;

				&:hover {
					color: ${colors.blue};
				}

				&.active {
					color: ${colors.blue};
					border-bottom-color: ${colors.blue};
				}

				.tab-badge {
					display: inline-flex;
					align-items: center;
					justify-content: center;
					min-width: 20px;
					height: 20px;
					padding: 0 6px;
					border-radius: 10px;
					background: #f0f0f0;
					color: #666;
					font-size: 11px;
					font-weight: 600;
					line-height: 1;
				}

				&.active .tab-badge {
					background: ${colors.blue};
					color: #fff;
				}

				.tab-badge-danger {
					background: ${colors.red} !important;
					color: #fff !important;
				}
			}
		}

		.tab-content {
			padding: 20px;
		}
	}
`;
