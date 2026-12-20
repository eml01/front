import FrancePayrollGate from '../components/FrancePayrollGate';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { ArrowLeftOutlined, CheckCircleOutlined, SwapOutlined } from '@ant-design/icons';
import { Button, Card, Empty, Form, Input, InputNumber, message, Radio, Select, Spin, Table, Tag } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { fetchConfig, fetchConventions, fetchMergedRules, updateConfig } from '../api';
import { IConvention, IMergedRule, IPayFranceConfig } from '../types';
import SilaeMappingCard from './SilaeMappingCard';

interface Props {
	className?: string;
}

const PayFranceSettings: React.FC<Props> = ({ className }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const history = useHistory();
	const {
		state: { activeDepartmentId },
	} = useContext(AppContext);

	const [config, setConfig] = useState<IPayFranceConfig | null>(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [form] = Form.useForm();

	// Convention
	const [conventions, setConventions] = useState<IConvention[]>([]);
	const [absenceTypes, setAbsenceTypes] = useState<any[]>([]);
	const [mergedRules, setMergedRules] = useState<IMergedRule[]>([]);
	const [rulesLoading, setRulesLoading] = useState(false);

	useEffect(() => {
		if (!activeDepartmentId) return;
		setLoading(true);

		Promise.all([
			fetchConfig(activeDepartmentId),
			fetchConventions(activeDepartmentId),
		])
			.then(([configRes, convRes]) => {
				const cfg = configRes.data?.config ?? null;
				setConfig(cfg);
				setAbsenceTypes(configRes.data?.absence_types ?? []);
				if (cfg) {
					form.setFieldsValue({
						default_method: cfg.default_method,
						default_base: cfg.default_base,
						week_start_day: cfg.week_start_day ?? 1,
						overtime_settlement: cfg.overtime_settlement ?? 'paid',
						rcr_basis: cfg.rcr_basis ?? undefined,
						rest_absence_rules: cfg.rest_absence_rules ?? {},
						annual_contingent: cfg.annual_contingent ?? undefined,
						company_headcount: cfg.company_headcount ?? undefined,
						collective_agreement_id: cfg.collective_agreement_id ?? undefined,
					});
				}
				setConventions(convRes.data?.conventions ?? []);
			})
			.catch(handleError)
			.finally(() => setLoading(false));
	}, [activeDepartmentId]);

	// Load merged rules when config changes
	useEffect(() => {
		if (!activeDepartmentId) return;
		setRulesLoading(true);
		fetchMergedRules(activeDepartmentId)
			.then(({ data }) => {
				setMergedRules(data?.rules ?? []);
			})
			.catch(handleError)
			.finally(() => setRulesLoading(false));
	}, [activeDepartmentId, config?.collective_agreement_id]);

	const handleSave = (values: Record<string, unknown>) => {
		if (!activeDepartmentId) return;
		setSaving(true);
		const payload = {
			...values,
			collective_agreement_id: values.collective_agreement_id ?? null,
			// An absence with no counter chosen is simply not a recovery.
			rest_absence_rules: Object.fromEntries(
				Object.entries((values.rest_absence_rules ?? {}) as Record<string, unknown>).filter(([, kind]) => Boolean(kind)),
			),
		};
		updateConfig(activeDepartmentId, payload)
			.then(({ data }) => {
				setConfig(data?.config ?? data);
				message.success(t('GLOBAL.SAVE_OK'));
			})
			.catch(handleError)
			.finally(() => setSaving(false));
	};

	const rulesColumns = [
		{
			title: 'Règle',
			dataIndex: 'label',
			key: 'label',
			width: 200,
		},
		{
			title: 'Seuil légal',
			key: 'legal',
			width: 120,
			render: (_: unknown, r: IMergedRule) => (
				<span>{r.legal_threshold} {r.threshold_unit}</span>
			),
		},
		{
			title: 'Seuil convention',
			key: 'convention',
			width: 140,
			render: (_: unknown, r: IMergedRule) =>
				r.convention_threshold != null ? (
					<span>{r.convention_threshold} {r.threshold_unit}</span>
				) : (
					<span style={{ color: '#bbb' }}>—</span>
				),
		},
		{
			title: 'Seuil appliqué',
			key: 'applied',
			width: 140,
			render: (_: unknown, r: IMergedRule) => {
				const isConvention = r.source === 'convention';
				return (
					<span style={{ fontWeight: 600, color: isConvention ? '#7c3aed' : colors.blue }}>
						{r.threshold_value} {r.threshold_unit}
						{isConvention && (
							<Tag color="purple" style={{ marginLeft: 6, fontSize: 10 }}>Conv.</Tag>
						)}
					</span>
				);
			},
		},
		{
			title: 'Source',
			key: 'source',
			width: 100,
			render: (_: unknown, r: IMergedRule) =>
				r.source === 'convention' ? (
					<Tag color="purple" icon={<SwapOutlined />}>Convention</Tag>
				) : (
					<Tag icon={<CheckCircleOutlined />}>Légal</Tag>
				),
		},
	];

	return (
		<div className={className}>
			<div className="header">
				<Button icon={<ArrowLeftOutlined />} type="text" onClick={() => history.goBack()} />
				<h2>Paramètres du rapport de paie</h2>
			</div>

			<Spin spinning={loading}>
				<Card title="Configuration générale" style={{ marginBottom: 24 }}>
					<Form form={form} layout="vertical" onFinish={handleSave}>
						<Form.Item name="default_method" label="Méthode par défaut">
							<Radio.Group>
								<Radio.Button value="weekly">Hebdomadaire</Radio.Button>
								<Radio.Button value="monthly_smoothing">Lissage mensuel</Radio.Button>
							</Radio.Group>
						</Form.Item>
						<Form.Item name="default_base" label="Base de calcul par défaut">
							<Radio.Group>
								<Radio.Button value="planning">Planning</Radio.Button>
								<Radio.Button value="clocking">Pointage</Radio.Button>
							</Radio.Group>
						</Form.Item>
						<Form.Item
							name="week_start_day"
							label="Premier jour de la semaine de paie"
							extra="Les heures supplémentaires se décomptent à la semaine. Une semaine à cheval sur deux rapports est rattachée à celui qui contient son dernier jour. La semaine légale commence le lundi ; ne changez ce jour que si un accord applicable définit une autre période de sept jours."
						>
							<Select style={{ maxWidth: 500 }} options={['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map((label, index) => ({ value: index + 1, label }))} />
						</Form.Item>
						<Form.Item
							name="overtime_settlement"
							label="Règlement des heures supplémentaires"
							extra="Le remplacement se calcule sur l’heure majorée : 4 h à 25 % donnent 5 h de repos, ou 1 h si seule la majoration est remplacée. Les heures intégralement remplacées ne s’imputent pas sur le contingent. Les heures complémentaires des temps partiels ne sont jamais converties."
						>
							<Select
								style={{ maxWidth: 500 }}
								options={[
									{ value: 'paid', label: 'Payées' },
									{ value: 'rest', label: 'Remplacées par du repos (base et majoration)' },
									{ value: 'premium_rest', label: 'Base payée, majoration en repos' },
								]}
							/>
						</Form.Item>
						<Form.Item
							name="rcr_basis"
							label="Fondement du repos de remplacement"
							extra="Accord applicable, ou décision de l’employeur avec non-opposition du CSE s’il existe. Obligatoire dès que les heures ne sont pas simplement payées : un réglage ne crée pas ce fondement."
						>
							<Input style={{ maxWidth: 500 }} placeholder="Accord d’entreprise du 12/03/2025, article 4" />
						</Form.Item>
						<Form.Item
							name="annual_contingent"
							label="Contingent annuel d’heures supplémentaires"
							extra="Au-delà, le salarié acquiert une contrepartie obligatoire en repos. Laissez vide pour reprendre celui de la convention, à défaut les 220 heures légales."
						>
							<InputNumber min={0} max={9999} style={{ width: 200 }} addonAfter="h/an" />
						</Form.Item>
						<Form.Item
							name="company_headcount"
							label="Effectif de l’entreprise"
							extra="Décide du taux de la contrepartie obligatoire en repos : 50 % jusqu’à 20 salariés, 100 % au-delà. C’est l’effectif de l’entreprise, pas celui de cet établissement. Sans lui, la contrepartie n’est pas calculée."
						>
							<InputNumber min={1} max={999999} style={{ width: 200 }} addonAfter="salariés" />
						</Form.Item>
						{absenceTypes.length > 0 && (
							<Form.Item
								label="Absences qui décomptent un repos"
								extra="Une absence approuvée de ce type au planning retire ses heures du compteur correspondant, et la retirer les rend. Laissez vide pour les absences qui ne sont pas une récupération."
							>
								{absenceTypes.map((type) => (
									<Form.Item
										key={type.dayoff_type_id}
										name={['rest_absence_rules', String(type.dayoff_type_id)]}
										label={type.dayoff?.name || type.name || `Absence #${type.dayoff_type_id}`}
										style={{ marginBottom: 12 }}
									>
										<Select
											allowClear
											style={{ maxWidth: 500 }}
											placeholder="Ne décompte aucun repos"
											options={[
												{ value: 'rcr', label: 'Repos de remplacement' },
												{ value: 'cor', label: 'Contrepartie obligatoire en repos' },
											]}
										/>
									</Form.Item>
								))}
							</Form.Item>
						)}
						<Form.Item
							name="collective_agreement_id"
							label="Convention collective"
							extra="Sélectionnez la convention applicable. Les seuils les plus protecteurs seront automatiquement appliqués."
						>
							<Select
								allowClear
								placeholder="Aucune convention (règles légales uniquement)"
								showSearch
								optionFilterProp="children"
								style={{ maxWidth: 500 }}
							>
								{conventions.map((c) => (
									<Select.Option key={c.id} value={c.id}>
										{c.label}
									</Select.Option>
								))}
							</Select>
						</Form.Item>
						<Button type="primary" htmlType="submit" loading={saving}>
							{t('GLOBAL.SAVE')}
						</Button>
					</Form>
				</Card>

				<Card title="Règles applicables (légal + convention)" className="rules-card">
					<Spin spinning={rulesLoading}>
						{mergedRules.length === 0 && !rulesLoading ? (
							<Empty
								description="Aucune règle configurée"
								image={Empty.PRESENTED_IMAGE_SIMPLE}
							/>
						) : (
							<Table
								dataSource={mergedRules}
								columns={rulesColumns}
								rowKey="code"
								pagination={false}
								size="small"
								rowClassName={(r) => (r.source === 'convention' ? 'row-convention' : '')}
							/>
						)}
					</Spin>
				</Card>

				<SilaeMappingCard />
			</Spin>
		</div>
	);
};

export default styled((props: Props) => <FrancePayrollGate><PayFranceSettings {...props} /></FrancePayrollGate>)`
	.header {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-bottom: 24px;

		h2 {
			margin: 0;
		}
	}

	.rules-card {
		.row-convention {
			background: #f5f3ff;
		}
	}
`;
