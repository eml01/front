import AppContext from '@/pages/app/context';
import { Button, Card, DatePicker, Form, Input, Modal, Select, Spin, Switch, message } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { fetchLeavePolicy, resetLeavePolicy, saveLeavePolicy } from '../api';
import LeaveAlert from '../components/LeaveAlert';
import { showPayrollError } from '../components/PayrollError';
import { MONTHS } from '../types';

const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

const KINDS = [
	['paid_leave', 'Congés payés'],
	['ordinary_sickness', 'Maladie non professionnelle'],
	['occupational_sickness', 'Accident du travail / maladie professionnelle'],
	['assimilated', 'Assimilée à du travail pour les CP'],
	['excluded', 'Sans acquisition de CP'],
];

/** First day of the acquisition period holding today, the date that needs no re-entry. */
const defaultStartDate = (referenceMonth: number) => {
	const start = moment().month(referenceMonth - 1).startOf('month');
	return start.isAfter(moment(), 'day') ? start.subtract(1, 'year') : start;
};

/**
 * The leave rules belong to the establishment, not to a report: they are shared by every
 * period, so they live with the other HR settings rather than inside a monthly report.
 */
const LeavePolicyCard: React.FC = () => {
	const {
		state: { activeDepartmentId },
	} = useContext(AppContext);
	const [form] = Form.useForm();
	const [types, setTypes] = useState<any[]>([]);
	const [locked, setLocked] = useState(false);
	const [configured, setConfigured] = useState(false);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [recorded, setRecorded] = useState({ employees: 0, lots: 0, movements: 0 });
	const [resetting, setResetting] = useState(false);
	const [confirmation, setConfirmation] = useState('');
	// What the activation built, so switching the tracking on says so instead of leaving the
	// reader to open a report and find out.
	const [prepared, setPrepared] = useState<{ employees: number; issues: any[] } | null>(null);

	useEffect(() => {
		if (!activeDepartmentId) return;
		setLoading(true);
		fetchLeavePolicy(activeDepartmentId)
			.then(({ data }) => {
				setLocked(Boolean(data.policy_locked));
				setConfigured(Boolean(data.policy));
				setRecorded(data.recorded || { employees: 0, lots: 0, movements: 0 });
				const absenceTypes = data.absence_types || [];
				setTypes(absenceTypes);
				// An absence nobody has classified is neutral: assimilated to work neither grants a
				// right nor takes one away, so it is the safe value to start from.
				const suggested = absenceTypes.reduce((rules: Record<string, string>, type: any) => {
					rules[String(type.dayoff_type_id)] = type.suggested_rule || 'assimilated';
					return rules;
				}, {});
				const referenceMonth = data.policy?.reference_month ?? 6;
				// No unit is assumed. It is the one setting that cannot be changed once rights exist,
				// and a default of ouvrables let an establishment that counts in ouvrés activate
				// without noticing: 2,5 days a month instead of 2,08, every week of leave counted as
				// six days, and the only way back was to erase the counters and start over.
				form.setFieldsValue({
					reference_month: 6,
					working_weekdays: [1, 2, 3, 4, 5],
					leave_weekdays: [1, 2, 3, 4, 5, 6],
					...data.policy,
					start_date: moment(data.policy?.start_date ?? defaultStartDate(referenceMonth)),
					carryover_months: data.policy?.carryover_months ?? 'none',
					absence_rules: { ...suggested, ...data.policy?.absence_rules },
				});
			})
			.catch((error) => showPayrollError(error, 'Chargement des règles de congés impossible'))
			.finally(() => setLoading(false));
	}, [activeDepartmentId, form]);

	const save = (values: any) => {
		if (!activeDepartmentId) return;
		setSaving(true);
		saveLeavePolicy(activeDepartmentId, {
			...values,
			start_date: values.start_date?.format ? values.start_date.format('YYYY-MM-DD') : values.start_date,
			carryover_months: values.carryover_months === 'none' ? null : values.carryover_months,
			absence_rules: values.absence_rules || {},
		})
			.then(({ data }) => {
				setConfigured(true);
				setLocked(true);
				setPrepared(data?.prepared ?? null);
				message.success('Règles CP enregistrées');
			})
			.catch((error) => showPayrollError(error, 'Enregistrement des règles de congés impossible'))
			.finally(() => setSaving(false));
	};

	const reset = () => {
		if (!activeDepartmentId) return;
		setSaving(true);
		resetLeavePolicy(activeDepartmentId)
			.then(() => {
				setConfigured(false);
				setLocked(false);
				setPrepared(null);
				setRecorded({ employees: 0, lots: 0, movements: 0 });
				setResetting(false);
				setConfirmation('');
				message.success('Suivi des congés remis à zéro. Réglez les règles, puis réactivez-le.');
			})
			.catch((error) => showPayrollError(error, 'Réinitialisation impossible'))
			.finally(() => setSaving(false));
	};

	if (loading) return <Spin />;

	return (
		<Card title="Règles de congés payés France">
			{/* Filling the form in is not the same as recording it, and nothing on screen said
				which of the two had happened. */}
			<div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, fontSize: 13 }}>
				<Switch checked={configured} loading={saving} onChange={(next) => (next ? form.submit() : setResetting(true))} />
				<span>
					{configured
						? 'Suivi des congés payés activé pour cet établissement. L’arrêter remet les compteurs à zéro.'
						: 'Suivi des congés payés désactivé : aucun compteur n’est calculé. Vérifiez les règles ci-dessous, puis activez-le.'}
				</span>
			</div>
			<LeaveAlert
				type="info"
				showIcon
				style={{ marginBottom: 16 }}
				message={
					configured
						? 'Ces réglages s’appliquent à toutes les périodes de cet établissement.'
						: 'Rien n’est enregistré tant que le suivi n’est pas activé, même si tous les champs sont remplis.'
				}
				description="Les absences reconnues sont préremplies. Adaptez les choix si vos accords prévoient des dispositions différentes. Les soldes de départ se saisissent ensuite salarié par salarié, dans l’onglet Congés payés d’un rapport."
			/>
			{/* Activation builds the counters. Saying how many salariés it covered is what tells
				the reader the tracking is live, rather than sending them to look for it. */}
			{prepared && (
				<LeaveAlert
					type={prepared.issues.length > 0 ? 'warning' : 'success'}
					showIcon
					style={{ marginBottom: 16 }}
					message={
						prepared.employees > 0
							? `Compteurs calculés pour ${prepared.employees} salarié(s). Ils sont visibles dès maintenant sur les fiches et dans les rapports.`
							: 'Aucun compteur à calculer pour le moment : aucun mois complet ne s’est écoulé depuis la date de début du calcul.'
					}
					description={
						prepared.issues.length > 0
							? `${prepared.issues.length} salarié(s) gardent leurs droits acquis mais leurs congés pris n’ont pas pu être déduits. Ouvrez l’onglet Congés payés d’un rapport pour voir lesquels et pourquoi.`
							: undefined
					}
				/>
			)}
			{locked && (
				<LeaveAlert
					type="info"
					showIcon
					message="Des droits à congés ont déjà été enregistrés."
					description="L’unité, la période de référence et les calendriers sont en lecture seule pour conserver les compteurs existants. La date de début du calcul, la période de prise et le classement des absences restent modifiables. Pour les autres paramètres, contactez le support."
				/>
			)}
			<Form
				form={form}
				layout="vertical"
				onFinish={save}
				// The switch submits the form, so a missing field has to say so where the reader is
				// looking: otherwise the switch simply stays off with no reason given.
				onFinishFailed={() => message.warning('Complétez les règles signalées avant d’activer le suivi.')}
				scrollToFirstError
				style={{ maxWidth: 720, marginTop: 16 }}
			>
				<Form.Item
					name="unit"
					label="Unité"
					rules={[{ required: true, message: 'Choisissez l’unité de vos bulletins de paie.' }]}
					extra={
						locked
							? undefined
							: 'Reprenez celle de vos bulletins de paie. Elle devient définitive dès que des droits sont enregistrés : la changer ensuite oblige à arrêter le suivi et à ressaisir les soldes de départ.'
					}
				>
					<Select
						disabled={locked}
						placeholder="Choisir l’unité"
						options={[
							{ value: 'ouvrables', label: 'Jours ouvrables : 30 jours par an, 2,5 par mois' },
							{ value: 'ouvres', label: 'Jours ouvrés : 25 jours par an, 2,08 par mois' },
						]}
					/>
				</Form.Item>
				<Form.Item name="reference_month" label="Premier mois de la période de référence" rules={[{ required: true }]}>
					<Select disabled={locked} options={MONTHS.map((label, index) => ({ value: index + 1, label }))} />
				</Form.Item>
				<Form.Item
					name="start_date"
					label="Date de début du calcul automatique"
					rules={[{ required: true }]}
					extra="Tout ce qui précède cette date vient des bulletins de paie et se saisit avec « Solde de départ ». Reculer la date fait recalculer les mois concernés à partir des plannings : vérifiez d’abord que toutes leurs absences y figurent. Avancer la date annule l’acquisition des mois exclus."
				>
					<DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
				</Form.Item>
				<Form.Item name="working_weekdays" label="Calendrier collectif ouvré" rules={[{ required: true }]}>
					<Select disabled={locked} mode="multiple" options={WEEKDAYS.map((label, index) => ({ value: index + 1, label }))} />
				</Form.Item>
				<Form.Item name="leave_weekdays" label="Six jours ouvrables (hors repos hebdomadaire)" rules={[{ required: true }]}>
					<Select disabled={locked} mode="multiple" options={WEEKDAYS.map((label, index) => ({ value: index + 1, label }))} />
				</Form.Item>
				<Form.Item
					name="carryover_months"
					label="Période de prise des congés acquis"
					extra="Passée cette échéance, les jours restants sortent des droits disponibles et s’affichent à part. Rien n’est retiré des compteurs : la perte se décide avec votre gestionnaire de paie. Ce réglage reste modifiable et s’applique aux périodes déjà enregistrées. Les reports légaux liés à la maladie ou à la parentalité ne sont pas calculés automatiquement."
				>
					<Select
						options={[
							{ value: 'none', label: 'Aucune échéance' },
							...[12, 15, 18, 24].map((months) => ({
								value: months,
								label: months + ' mois après la fin de la période d’acquisition',
							})),
						]}
					/>
				</Form.Item>
				{types.map((type) => (
					<Form.Item
						key={type.dayoff_type_id}
						name={['absence_rules', String(type.dayoff_type_id)]}
						label={type.dayoff?.name || type.name || `Absence #${type.dayoff_type_id}`}
						extra={
							/^retards?$/i.test((type.name || '').trim())
								? 'Les retards ne sont pas encore calculés à leur durée réelle : ne choisissez pas une exclusion des CP pour une absence de quelques minutes.'
								: !type.suggested_rule
								? 'Absence non reconnue d’après son nom : « Assimilée à du travail » est proposé, ce qui ne retire aucun droit. Changez-le si cette absence ne doit pas ouvrir de congés.'
								: undefined
						}
						rules={[{ required: true }]}
					>
						<Select options={KINDS.map(([value, label]) => ({ value, label }))} />
					</Form.Item>
				))}
				<Button type="primary" htmlType="submit" loading={saving}>
					{configured ? 'Enregistrer' : 'Activer le suivi des congés'}
				</Button>
			</Form>
			<Modal
				title="Recommencer le suivi des congés ?"
				visible={resetting}
				okText="Tout réinitialiser"
				cancelText="Annuler"
				okButtonProps={{ danger: true, disabled: confirmation !== 'REINITIALISER', loading: saving }}
				onCancel={() => { setResetting(false); setConfirmation(''); }}
				onOk={reset}
			>
				<p>
					Les droits ont été acquis d’après les règles enregistrées. Pour changer l’unité, la période de
					référence ou les calendriers, il faut repartir de zéro : les règles et les droits s’effacent ensemble.
				</p>
				<p>
					<strong>Seront définitivement supprimés</strong> pour cet établissement : les droits de{' '}
					{recorded.employees} salarié(s), soit {recorded.lots} période(s) d’acquisition et {recorded.movements}{' '}
					mouvement(s), y compris les soldes de départ saisis à la main et tout l’historique.
				</p>
				<p>
					Les rapports déjà clôturés gardent les chiffres figés à leur clôture : ce qui a été remis à la paie ne
					change pas. Les rapports en brouillon recalculeront leurs compteurs sur les nouvelles règles, une fois
					le suivi réactivé.
				</p>
				<p>Cette action est irréversible. Tapez REINITIALISER pour confirmer.</p>
				<Input
					aria-label="Confirmation de la réinitialisation"
					value={confirmation}
					onChange={(event) => setConfirmation(event.target.value.trim().toUpperCase())}
					placeholder="REINITIALISER"
				/>
			</Modal>
		</Card>
	);
};

export default LeavePolicyCard;
