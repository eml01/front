import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { Button, Form, Input, InputNumber, message, Modal, Popconfirm, Select } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import styled from 'styled-components';
import { fetchLeavePolicy, saveLeaveOpening } from '../api';
import { payrollNumber } from '../format';
import { recordedOpening, referencePeriodChoices } from '../referencePeriods';
import ManualEntriesFlag from './ManualEntriesFlag';

interface Props {
	className?: string;
	recordId?: string;
	/** The ledger's answer, as useFrenchLeaveLedger reads it. Nothing is rendered without one. */
	balance?: any;
	onSaved?: () => void;
}

/**
 * The one entry an establishment makes by hand for a salarié's paid leave: what the last payslip
 * before Shyfter said, per acquisition period already under way.
 *
 * Everything after it is calculated. That is why this replaces the leave allotment of the HR
 * profile on an establishment that tracks its congés payés: the allotment was a figure somebody
 * kept re-entering, in hours, against a right the law counts in jours and the ledger already
 * holds. Same mechanism and same endpoint as the payroll report, so the two cannot diverge.
 *
 * Renders nothing outside France, and nothing until the establishment turns the tracking on.
 */
const LeaveOpeningBalance: React.FC<Props> = ({ className, recordId, balance, onSaved }) => {
	const {
		state: { activeDepartmentId },
	} = useContext(AppContext);
	const tracked = Boolean(balance?.tracked);
	const [policy, setPolicy] = useState<any>(null);
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	// The period drives what the dialog shows and whether there is anything to take back. Held
	// here rather than watched on the form, which answers a beat late.
	const [selected, setSelected] = useState<string | undefined>(undefined);
	const [form] = Form.useForm();

	useEffect(() => {
		if (!tracked || !activeDepartmentId) {
			return;
		}
		fetchLeavePolicy(activeDepartmentId)
			.then(({ data }) => setPolicy(data?.policy ?? data))
			.catch(() => setPolicy(null));
	}, [tracked, activeDepartmentId]);

	if (!tracked) return null;

	const manual = balance?.balance?.manual;
	const periods = referencePeriodChoices(policy, manual);
	const available = balance?.balance?.available;
	const unit = balance?.unit === 'ouvres' ? 'jours ouvrés' : 'jours ouvrables';
	const recorded = recordedOpening(manual, selected);

	/** What is already recorded for a period, so the reader corrects a figure instead of guessing it. */
	const entered = (referenceStart?: string) => {
		const already = recordedOpening(manual, referenceStart);

		return { acquired: already?.acquired ?? 0, taken: already?.taken ?? 0, reason: already?.reason ?? '' };
	};

	// The period the balance stands on, or N-1 when there is none: never empty, so reopening
	// corrects the figure instead of offering to add a second one.
	const openDialog = () => {
		const start = periods.find((period) => recordedOpening(manual, period.value))?.value ?? periods[0]?.value;
		setSelected(start);
		form.setFieldsValue({ reference_start: start, ...entered(start) });
		setOpen(true);
	};

	const onPeriod = (value: string) => {
		setSelected(value);
		form.setFieldsValue(entered(value));
	};

	const save = (values: any, done: string) => {
		if (!activeDepartmentId || !recordId) {
			return;
		}
		setBusy(true);
		saveLeaveOpening(activeDepartmentId, Number(recordId), values)
			.then(() => {
				message.success(done);
				setOpen(false);
				form.resetFields();
				onSaved?.();
			})
			.catch((error) =>
				message.error(error?.response?.data?.message ?? "Le solde de départ n'a pas pu être enregistré."),
			)
			.finally(() => setBusy(false));
	};

	// Nothing is erased: the ledger appends a movement bringing this source back to zero, so the
	// figure and its withdrawal both stay in the history.
	const onDelete = () =>
		save(
			{ reference_start: selected, acquired: 0, taken: 0, reason: form.getFieldValue('reason') || 'Solde de départ supprimé' },
			'Solde de départ supprimé.',
		);

	return (
		<div className={className}>
			<div className="figures">
				<span className="label">Congés payés disponibles</span>
				<strong>
					{payrollNumber(available)} {unit}
				</strong>
			</div>
			<ManualEntriesFlag entries={balance?.balance?.manual} label="Un solde a été saisi à la main" />
			<p className="help">
				Les droits sont tenus par le rapport de paie et se calculent tout seuls. La seule saisie est le solde
				repris du dernier bulletin, une seule fois, sur la période d’acquisition en cours au démarrage
				ou sur la précédente.
			</p>
			{/* The period comes from the leave policy. Until it has loaded there is none to enter
			    the balance against, and a dialog offering an empty settled field is a dead end. */}
			<Button size="small" onClick={openDialog} disabled={!periods.length}>
				Solde de départ
			</Button>
			<Modal
				title="Solde de départ du salarié"
				visible={open}
				onCancel={() => setOpen(false)}
				footer={[
					recorded ? (
						<Popconfirm
							key="delete"
							title={`Retirer le solde de départ de cette période : ${payrollNumber(recorded.acquired)} j acquis et ${payrollNumber(recorded.taken)} j déjà pris ?`}
							okText="Supprimer"
							cancelText="Annuler"
							onConfirm={onDelete}
						>
							<Button danger loading={busy}>
								Supprimer
							</Button>
						</Popconfirm>
					) : null,
					<Button key="cancel" onClick={() => setOpen(false)}>
						Annuler
					</Button>,
					<Button key="save" type="primary" loading={busy} onClick={() => form.submit()}>
						Enregistrer
					</Button>,
				]}
			>
				<Form form={form} layout="vertical" onFinish={(values) => save(values, 'Solde de départ enregistré.')}>
					<p>
						Recopiez les jours acquis et déjà pris sur le dernier bulletin avant le{' '}
						{policy?.start_date ? moment(policy.start_date).format('DD/MM/YYYY') : 'démarrage'}. Les mois
						suivants sont calculés automatiquement. Un seul solde par salarié : l’enregistrer sur une
						autre période l’y déplace, il ne s’en ajoute pas un second.
					</p>
					<Form.Item name="reference_start" label="Période d’acquisition concernée" rules={[{ required: true }]}>
						<Select options={periods} onChange={onPeriod} />
					</Form.Item>
					{/* A payslip reads 9,75 j: without the separator the comma was dropped and 9,75 saved as 975.
					    The separator takes the comma and the point alike. */}
					<Form.Item name="acquired" label="Acquis" rules={[{ required: true }]}>
						<InputNumber min={0} decimalSeparator="," />
					</Form.Item>
					<Form.Item name="taken" label="Déjà pris" rules={[{ required: true }]}>
						<InputNumber min={0} decimalSeparator="," />
					</Form.Item>
					<Form.Item name="reason" label="Motif" rules={[{ required: true }]}>
						<Input.TextArea />
					</Form.Item>
				</Form>
			</Modal>
		</div>
	);
};

export default styled(LeaveOpeningBalance)`
	.figures {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin-bottom: 4px;

		.label {
			color: ${colors.grey};
		}
	}

	.help {
		color: ${colors.grey};
		font-size: 12px;
		margin: 4px 0 8px;
		max-width: 520px;
	}
`;
