import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Button, Col, DatePicker, Form, Input, message, Modal, Row, Select, Tag } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { calculatePeriod, createPeriod, deletePeriod, fetchConfig, updatePeriod } from './api';
import { showPayrollError } from './components/PayrollError';
import { CalculationBase, CalculationMethod, IPayFranceConfig, IPeriod } from './types';

interface Props {
	className?: string;
	visible: boolean;
	onClose: () => void;
	onCreated: () => void;
	period?: IPeriod | null;
}

interface IUserCategory {
	id: number;
	name: string;
}

const MONTHS = [
	{ value: 0, label: 'Janvier' },
	{ value: 1, label: 'Février' },
	{ value: 2, label: 'Mars' },
	{ value: 3, label: 'Avril' },
	{ value: 4, label: 'Mai' },
	{ value: 5, label: 'Juin' },
	{ value: 6, label: 'Juillet' },
	{ value: 7, label: 'Août' },
	{ value: 8, label: 'Septembre' },
	{ value: 9, label: 'Octobre' },
	{ value: 10, label: 'Novembre' },
	{ value: 11, label: 'Décembre' },
];

const PayFrancePeriodCreate: React.FC<Props> = ({ className, visible, onClose, onCreated, period: editPeriod }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const {
		state: { activeDepartmentId },
	} = useContext(AppContext);

	const isEditMode = !!editPeriod;

	const [loading, setLoading] = useState(false);
	const [saving, setSaving] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [config, setConfig] = useState<IPayFranceConfig | null>(null);
	const [categories, setCategories] = useState<IUserCategory[]>([]);

	// Form values
	const [method, setMethod] = useState<CalculationMethod>('monthly_smoothing');
	const [calcBase, setCalcBase] = useState<CalculationBase>('planning');
	const [month, setMonth] = useState<number>(moment().month());
	const [year, setYear] = useState<number>(moment().year());
	const [customStartDate, setCustomStartDate] = useState<moment.Moment | null>(null);
	const [customEndDate, setCustomEndDate] = useState<moment.Moment | null>(null);
	const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
	const [notes, setNotes] = useState<string>('');

	const periodDates = useMemo(() => {
		if (method === 'monthly_smoothing') {
			const start = moment({ year, month }).startOf('month');
			const end = moment({ year, month }).endOf('month');
			return { start, end };
		}
		return { start: customStartDate, end: customEndDate };
	}, [method, month, year, customStartDate, customEndDate]);

	useEffect(() => {
		if (!activeDepartmentId || !visible) return;
		setLoading(true);
		Promise.all([
			fetchConfig(activeDepartmentId),
			axios.get(`${process.env.REACT_APP_API_URL}/v3/user-categories`, {
				params: { departmentId: activeDepartmentId },
			}),
		])
			.then(([configRes, catRes]) => {
				const cfg = configRes.data?.config ?? null;
				setConfig(cfg);
				if (editPeriod) {
					setMethod(editPeriod.calculation_method);
					setCalcBase(editPeriod.calculation_base);
					const startM = moment(editPeriod.start_date);
					setMonth(startM.month());
					setYear(startM.year());
					if (editPeriod.calculation_method === 'weekly') {
						setCustomStartDate(startM);
						setCustomEndDate(moment(editPeriod.end_date));
					}
					setSelectedCategories(
						(editPeriod.categories ?? []).map((c) => c.user_category_id),
					);
					setNotes(editPeriod.notes ?? '');
				} else if (cfg) {
					setMethod(cfg.default_method);
					setCalcBase(cfg.default_base);
				}
				const cats = catRes.data?.userCategories ?? catRes.data?.data ?? catRes.data ?? [];
				setCategories(
					Array.isArray(cats)
						? cats.map((c: Record<string, unknown>) => ({ id: Number(c.id), name: String(c.name ?? '') }))
						: [],
				);
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	}, [activeDepartmentId, visible]);

	const handleSave = () => {
		if (!activeDepartmentId || !periodDates.start || !periodDates.end) return;
		setSaving(true);

		const payload = {
			calculation_method: method,
			calculation_base: calcBase,
			start_date: periodDates.start.format('YYYY-MM-DD'),
			end_date: periodDates.end.format('YYYY-MM-DD'),
			category_ids: selectedCategories,
			notes: notes.trim() || null,
		};

		if (isEditMode && editPeriod) {
			updatePeriod(activeDepartmentId, editPeriod.id, payload)
				.then(() => {
					message.success('Période mise à jour');
					onCreated();
					resetForm();
				})
				.catch(handleError)
				.finally(() => setSaving(false));
		} else {
			createPeriod(activeDepartmentId, payload)
				.then(({ data }) => {
					const newPeriodId = data?.period?.id ?? data?.id;
					if (!newPeriodId) return;
					message.loading('Calcul en cours...', 0);
					// The period exists from here on: a refused calculation still closes the form and
					// lists it with the reason, since a retry from the form would create it again.
					return calculatePeriod(activeDepartmentId, newPeriodId)
						.then(() => {
							message.destroy();
							message.success('Période créée et calculée');
						})
						.catch((error) => {
							message.destroy();
							showPayrollError(error, 'Période créée, mais son calcul est impossible');
						});
				})
				.then(() => {
					onCreated();
					resetForm();
				})
				.catch((error) => showPayrollError(error, 'Création de la période impossible'))
				.finally(() => setSaving(false));
		}
	};

	const resetForm = () => {
		setMethod('monthly_smoothing');
		setCalcBase('planning');
		setMonth(moment().month());
		setYear(moment().year());
		setCustomStartDate(null);
		setCustomEndDate(null);
		setSelectedCategories([]);
		setNotes('');
	};

	const handleCancel = () => {
		resetForm();
		onClose();
	};

	const handleDelete = () => {
		if (!activeDepartmentId || !editPeriod) return;
		Modal.confirm({
			title: 'Supprimer la période',
			content: 'Cette action est irréversible. Toutes les données associées (heures, absences, primes) seront supprimées.',
			okText: 'Supprimer',
			okType: 'danger',
			cancelText: 'Annuler',
			onOk: () => {
				setDeleting(true);
				return deletePeriod(activeDepartmentId, editPeriod.id)
					.then(() => {
						message.success('Période supprimée');
						onCreated();
						resetForm();
					})
					.catch(handleError)
					.finally(() => setDeleting(false));
			},
		});
	};

	const canCreate = () => {
		if (!periodDates.start || !periodDates.end) return false;
		return true;
	};

	return (
		<Modal
			className={className}
			visible={visible}
			title={isEditMode ? 'Modifier la période' : 'Nouvelle période de paie'}
			onCancel={handleCancel}
			width={680}
			footer={
				<div className="modal-footer">
					<div className="footer-left">
						{isEditMode && editPeriod?.status === 'draft' && (
							<Button
								key="delete"
								danger
								loading={deleting}
								onClick={handleDelete}
							>
								Supprimer la période
							</Button>
						)}
					</div>
					<div className="footer-right">
						<Button key="cancel" onClick={handleCancel}>
							Annuler
						</Button>
						<Button
							key="save"
							type="primary"
							loading={saving}
							disabled={!canCreate()}
							onClick={handleSave}
						>
							{isEditMode ? 'Enregistrer' : 'Créer la période'}
						</Button>
					</div>
				</div>
			}
		>
			<Form layout="vertical">
				{/* 1. Méthode de calcul */}
				<div className="section">
					<div className="section-label">Méthode de calcul</div>
					<Row gutter={16}>
						<Col span={12}>
							<div
								className={`method-card ${method === 'monthly_smoothing' ? 'selected' : ''}`}
								onClick={() => setMethod('monthly_smoothing')}
							>
								<div className="method-title">Lissage mensuel</div>
								<div className="method-desc">
									Du 1er au dernier jour du mois. Heures sup. calculées sur le mois.
								</div>
							</div>
						</Col>
						<Col span={12}>
							<div
								className={`method-card ${method === 'weekly' ? 'selected' : ''}`}
								onClick={() => setMethod('weekly')}
							>
								<div className="method-title">Semaines complètes</div>
								<div className="method-desc">
									Lundi au dimanche. Heures sup. calculées par semaine ISO.
								</div>
							</div>
						</Col>
					</Row>
				</div>

				{/* 2. Mois / Dates */}
				<div className="section">
					<div className="section-label">Mois</div>
					{method === 'monthly_smoothing' ? (
						<>
							<Row gutter={16}>
								<Col span={12}>
									<Select
										value={month}
										onChange={(val: number) => setMonth(val)}
										style={{ width: '100%' }}
									>
										{MONTHS.map((m) => (
											<Select.Option key={m.value} value={m.value}>
												{m.label}
											</Select.Option>
										))}
									</Select>
								</Col>
								<Col span={12}>
									<Select
										value={year}
										onChange={(val: number) => setYear(val)}
										style={{ width: '100%' }}
									>
										{[moment().year(), moment().year() - 1].map((y) => (
											<Select.Option key={y} value={y}>
												{y}
											</Select.Option>
										))}
									</Select>
								</Col>
							</Row>
							{periodDates.start && periodDates.end && (
								<div className="hint">
									Période effective : du {periodDates.start.format('DD/MM/YYYY')} au{' '}
									{periodDates.end.format('DD/MM/YYYY')}
								</div>
							)}
						</>
					) : (
						<Row gutter={16}>
							<Col span={12}>
								<DatePicker
									value={customStartDate}
									onChange={(val) => setCustomStartDate(val)}
									format="DD/MM/YYYY"
									placeholder="Date de début"
									style={{ width: '100%' }}
								/>
							</Col>
							<Col span={12}>
								<DatePicker
									value={customEndDate}
									onChange={(val) => setCustomEndDate(val)}
									format="DD/MM/YYYY"
									placeholder="Date de fin"
									style={{ width: '100%' }}
								/>
							</Col>
						</Row>
					)}
				</div>

				{/* 3. Base de calcul */}
				<div className="section">
					<div className="section-label">Base de calcul</div>
					<div className="toggle-group">
						<Button
							type={calcBase === 'planning' ? 'primary' : 'default'}
							onClick={() => setCalcBase('planning')}
						>
							Planning
						</Button>
						<Button
							type={calcBase === 'clocking' ? 'primary' : 'default'}
							onClick={() => setCalcBase('clocking')}
						>
							Pointage
						</Button>
					</div>
					<div className="hint">
						Planning = shifts planifiés / Pointage = heures réellement pointées
					</div>
				</div>

				{/* 4. Statuts employés */}
				<div className="section">
					<div className="section-label">Statuts employés</div>
					<Select
						mode="multiple"
						value={selectedCategories}
						onChange={(vals: number[]) => setSelectedCategories(vals)}
						placeholder="Sélectionner les statuts"
						style={{ width: '100%' }}
						loading={loading}
						optionFilterProp="label"
						options={categories.map((cat) => ({ value: cat.id, label: cat.name }))}
						tagRender={({ label, closable, onClose: onTagClose }) => (
							<Tag closable={closable} onClose={onTagClose} color={colors.green}>
								{label}
							</Tag>
						)}
					/>
					<div className="hint">
						Seuls les employés correspondant à ces statuts seront inclus.
					</div>
				</div>

				{/* 5. Commentaire */}
				<div className="section">
					<div className="section-label">Commentaire</div>
					<Input.TextArea
						value={notes}
						onChange={(e) => setNotes(e.target.value)}
						rows={3}
						maxLength={1000}
						placeholder="Information à transmettre au comptable (motif de sortie, particularité du mois...)"
					/>
					<div className="hint">Repris sur le récapitulatif du rapport exporté.</div>
				</div>
			</Form>
		</Modal>
	);
};

export default styled(PayFrancePeriodCreate)`
	.section {
		margin-bottom: 24px;

		&:last-child {
			margin-bottom: 0;
		}
	}

	.section-label {
		font-weight: 600;
		margin-bottom: 8px;
		font-size: 14px;
		color: ${colors.blue};
	}

	.method-card {
		border: 2px solid #e8e8e8;
		border-radius: 8px;
		padding: 16px;
		cursor: pointer;
		transition: all 0.2s;
		text-align: center;

		&:hover {
			border-color: ${colors.green}88;
		}

		&.selected {
			border-color: ${colors.green};
			background: ${colors.greenExtraLight};
		}

		.method-title {
			font-weight: 600;
			font-size: 15px;
			margin-bottom: 6px;
			color: ${colors.blue};
		}

		.method-desc {
			font-size: 12px;
			color: ${colors.grey};
			line-height: 1.4;
		}
	}

	.hint {
		margin-top: 8px;
		font-size: 12px;
		color: ${colors.grey};
	}

	.toggle-group {
		display: flex;
		gap: 8px;
	}

	.modal-footer {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.footer-right {
		display: flex;
		gap: 8px;
	}
`;
