import AppContext from '@/pages/app/context';
import { Button, Card, Form, Input, InputNumber, Select, Spin, message } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { fetchConfig, updateConfig } from '../api';
import { showPayrollError } from '../components/PayrollError';

const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

const SETTLEMENTS = [
	{ value: 'paid', label: 'Payées' },
	{ value: 'rest', label: 'Remplacées par du repos (base et majoration)' },
	{ value: 'premium_rest', label: 'Base payée, majoration en repos' },
];

const REST_COUNTERS = [
	{ value: 'rcr', label: 'Repos de remplacement' },
	{ value: 'cor', label: 'Contrepartie obligatoire en repos' },
];

/**
 * How this establishment settles its overtime. These parameters decide what the Heures and the
 * Repos tabs of a payroll report compute, and they had no screen since the France payroll
 * settings route was removed.
 */
const OvertimeRestCard: React.FC = () => {
	const {
		state: { activeDepartmentId },
	} = useContext(AppContext);
	const [form] = Form.useForm();
	const [absenceTypes, setAbsenceTypes] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (!activeDepartmentId) return;
		setLoading(true);
		fetchConfig(activeDepartmentId)
			.then(({ data }) => {
				setAbsenceTypes(data?.absence_types ?? []);
				const config = data?.config;
				form.setFieldsValue({
					week_start_day: config?.week_start_day ?? 1,
					overtime_settlement: config?.overtime_settlement ?? 'paid',
					rcr_basis: config?.rcr_basis ?? undefined,
					annual_contingent: config?.annual_contingent ?? undefined,
					company_headcount: config?.company_headcount ?? undefined,
					rest_absence_rules: config?.rest_absence_rules ?? {},
				});
			})
			.catch((error) => showPayrollError(error, 'Chargement de la configuration impossible'))
			.finally(() => setLoading(false));
	}, [activeDepartmentId, form]);

	const save = (values: any) => {
		if (!activeDepartmentId) return;
		setSaving(true);
		updateConfig(activeDepartmentId, {
			...values,
			// An absence with no counter chosen is simply not a recovery.
			rest_absence_rules: Object.fromEntries(
				Object.entries((values.rest_absence_rules ?? {}) as Record<string, unknown>).filter(([, kind]) => Boolean(kind)),
			),
		})
			.then(() => message.success('Configuration enregistrée'))
			.catch((error) => showPayrollError(error, 'Enregistrement de la configuration impossible'))
			.finally(() => setSaving(false));
	};

	if (loading) return <Spin />;

	return (
		<Card title="Heures supplémentaires et repos" style={{ marginBottom: 24 }}>
			<Form form={form} layout="vertical" onFinish={save} style={{ maxWidth: 720 }}>
				<Form.Item
					name="week_start_day"
					label="Premier jour de la semaine de paie"
					rules={[{ required: true }]}
					extra="Les heures supplémentaires se décomptent à la semaine. Une semaine à cheval sur deux rapports est rattachée à celui qui contient son dernier jour. La semaine légale commence le lundi ; ne changez ce jour que si un accord applicable définit une autre période de sept jours."
				>
					<Select options={WEEKDAYS.map((label, index) => ({ value: index + 1, label }))} />
				</Form.Item>
				<Form.Item
					name="overtime_settlement"
					label="Règlement des heures supplémentaires"
					rules={[{ required: true }]}
					extra="Le remplacement se calcule sur l’heure majorée : 4 h à 25 % donnent 5 h de repos, ou 1 h si seule la majoration est remplacée. Les heures intégralement remplacées ne s’imputent pas sur le contingent. Les heures complémentaires des temps partiels ne sont jamais converties."
				>
					<Select options={SETTLEMENTS} />
				</Form.Item>
				{/* Read from the form at render time rather than from a watch, which is still undefined
					on the first paint and would ask for a basis the settlement does not need. */}
				<Form.Item noStyle shouldUpdate={(before, after) => before.overtime_settlement !== after.overtime_settlement}>
					{({ getFieldValue }) => {
						const paid = getFieldValue('overtime_settlement') === 'paid';

						return (
							<Form.Item
								name="rcr_basis"
								label="Fondement du repos de remplacement"
								rules={[{ required: !paid, message: 'Indiquez l’accord ou la décision qui autorise le remplacement.' }]}
								extra="Accord applicable, ou décision de l’employeur avec non-opposition du CSE s’il existe. Obligatoire dès que les heures ne sont pas simplement payées : un réglage ne crée pas ce fondement."
							>
								<Input placeholder="Accord d’entreprise du 12/03/2025, article 4" disabled={paid} />
							</Form.Item>
						);
					}}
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
								<Select allowClear placeholder="Ne décompte aucun repos" options={REST_COUNTERS} />
							</Form.Item>
						))}
					</Form.Item>
				)}
				<Button type="primary" htmlType="submit" loading={saving}>
					Enregistrer
				</Button>
			</Form>
		</Card>
	);
};

export default OvertimeRestCard;
