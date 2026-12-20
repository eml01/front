import AppContext from '@/pages/app/context';
import { openReportDownload } from '@/lib/reportDownload';
import { DownloadOutlined } from '@ant-design/icons';
import { Button, Dropdown, Menu, Modal, Spin, message } from 'antd';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IPayFranceExport } from '../types';
import { useExportRun } from './useExportRun';
import { showPayrollError } from './PayrollError';
import ExportRecipients, { IExportRecipient } from './ExportRecipients';

interface Props {
	periodId: number;
	periodStartDate?: string;
	disabled?: boolean;
	/** The establishment reads its sections as separate places of work. */
	splitBySection?: boolean;
	/** Who the file can be narrowed to. Without anybody to choose, the export starts at once. */
	employees?: IExportRecipient[];
	/** Lets the Exports tab refresh as soon as a run finishes. */
	onFinished?: () => void;
}

/** What the server does, in the order it does it, while the queued job runs. */
const STEPS = [
	'Mise à jour des congés et des repos de chaque salarié…',
	'Relecture du planning et des absences du mois…',
	'Calcul des heures, majorations et primes…',
	'Construction du fichier…',
];

/**
 * How long the export has been running, counted from when it was asked for.
 *
 * The moment comes from the caller rather than from this component being mounted: a Modal keeps
 * its children mounted once it has been opened, so a counter started on mount kept running
 * behind the closed dialog and the second export of the session opened on the first one's total.
 * The step is read off the elapsed time instead of being held, for the same reason.
 */
const Preparing: React.FC<{ splitBySection: boolean; startedAt: number }> = ({ splitBySection, startedAt }) => {
	const [elapsed, setElapsed] = useState(0);
	useEffect(() => {
		const measure = () => setElapsed(Math.max(0, Math.round((Date.now() - startedAt) / 1000)));
		measure();
		const tick = window.setInterval(measure, 1000);

		return () => window.clearInterval(tick);
	}, [startedAt]);
	const step = Math.min(STEPS.length - 1, Math.floor(elapsed / 8));

	return (
		<div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
			<Spin />
			<div>
				<p style={{ marginBottom: 8, fontWeight: 600 }}>{STEPS[step]}</p>
				<p style={{ marginBottom: 0, color: '#6b7280', fontSize: 12 }}>
					{splitBySection
						? 'Un fichier est construit par établissement, ce qui prend plus longtemps qu’un seul.'
						: 'Un rapport de soixante salariés demande en général moins d’une minute.'}{' '}
					Le fichier se téléchargera tout seul. Vous pouvez fermer cette fenêtre : il vous sera aussi envoyé par
					e-mail et restera dans l’onglet Exports.
				</p>
				<p style={{ margin: '4px 0 0', color: '#9ca3af', fontSize: 12 }}>{elapsed} s</p>
			</div>
		</div>
	);
};

const WAIVERS = {
	leave: {
		title: 'Exporter sans les congés de ces salariés ?',
		intro: 'Ces salariés ont posé au planning plus de jours de congés qu’ils n’en ont acquis depuis le début du calcul automatique. Leurs congés pris n’ont donc pas pu être enregistrés, et leurs compteurs annoncent plus de jours restants qu’il n’y en a réellement.',
		outro: 'La bonne correction est de saisir leur solde de départ dans l’onglet Congés payés, d’après leur dernier bulletin de paie. Si vous exportez maintenant, le fichier part avec ces soldes surévalués ; ils sont signalés en commentaire à côté de chaque solde concerné.',
	},
	inputs: {
		title: 'Exporter sans ces saisies de paie ?',
		intro: 'Ces montants ne viennent pas du planning, ils viennent de votre paie, et personne ne les a encore renseignés pour ces salariés.',
		outro: 'Si vous exportez maintenant, ces cases restent vides dans le fichier, et chacune porte un commentaire disant qu’elle n’a pas été renseignée. Une case vide n’est pas un zéro : votre gestionnaire de paie saura qu’il manque l’information, au lieu de lire un montant que personne n’a décidé.',
	},
} as const;

const ExportDropdown: React.FC<Props> = ({ periodId, disabled, splitBySection: perSection, employees = [], onFinished }) => {
	const { t } = useTranslation(undefined, { useSuspense: false });
	const {
		state: { hrPartners },
	} = useContext(AppContext);
	const { run, starting, start, dismiss } = useExportRun(periodId);
	const asked = useRef<{ format: string; split: boolean; employeeIds: number[] | null }>({ format: 'csv', split: false, employeeIds: null });
	// The file picked in the menu, waiting for who goes into it.
	const [choosing, setChoosing] = useState<{ format: string; split: boolean; label: string } | null>(null);
	// When the export was asked for. State and not a ref: the dialog has to be told about it.
	const [startedAt, setStartedAt] = useState(() => Date.now());
	const answered = useRef<number | null>(null);
	// Closing the question is not left to however the click arrived: one is on screen at a
	// time, and it goes when it is answered, when the run moves on, or when the page does.
	const asking = useRef<{ destroy: () => void } | null>(null);
	const closeQuestion = () => {
		asking.current?.destroy();
		asking.current = null;
	};
	useEffect(() => closeQuestion, []);

	// SILAE export is offered only when the SILAE integration is installed.
	const silaeInstalled = (hrPartners ?? []).some((p) => (p.name ?? '').toLowerCase() === 'silae');

	const launch = (
		format: string,
		split = false,
		acknowledged = { leave: false, inputs: false },
		employeeIds: number[] | null = null,
	) => {
		asked.current = { format, split, employeeIds };
		setStartedAt(Date.now());
		start(format, split, acknowledged, employeeIds).catch((error) => showPayrollError(error, 'Export impossible'));
	};

	const ask = (format: string, label: string, split = false) => {
		if (employees.length === 0) {
			launch(format, split);
			return;
		}
		setChoosing({ format, split, label });
	};

	// The job cannot ask a question, so it writes down what stopped it and the screen offers it.
	useEffect(() => {
		if (!run || answered.current === run.id) return;
		if (run.status === 'ready' && run.download_url) {
			answered.current = run.id;
			closeQuestion();
			openReportDownload(run.download_url);
			message.success(t('GLOBAL.EXPORT_SUCCESS'));
			onFinished?.();
			dismiss();

			return;
		}
		if (run.status === 'failed') {
			answered.current = run.id;
			closeQuestion();
			showPayrollError({ response: { status: 422, data: { errors: { export: run.messages ?? [] } } } }, 'Export impossible');
			onFinished?.();
			dismiss();

			return;
		}
		if (run.status === 'needs_confirmation' && run.blocked_by) {
			answered.current = run.id;
			closeQuestion();
			const waiver = WAIVERS[run.blocked_by];
			const already = { leave: run.acknowledged_leave, inputs: run.acknowledged_inputs };
			asking.current = Modal.confirm({
				title: waiver.title,
				width: 640,
				okText: 'Exporter quand même',
				okButtonProps: { danger: true },
				cancelText: 'Annuler',
				content: (
					<div>
						<p>{waiver.intro}</p>
						<ul style={{ maxHeight: '40vh', overflowY: 'auto', overflowWrap: 'anywhere', paddingLeft: 20 }}>
							{(run.messages ?? []).map((line, index) => (
								<li key={index} style={{ marginBottom: 6 }}>
									{line}
								</li>
							))}
						</ul>
						<p>{waiver.outro}</p>
					</div>
				),
				onOk: () => {
					closeQuestion();
					launch(
						asked.current.format,
						asked.current.split,
						{ ...already, [run.blocked_by as 'leave' | 'inputs']: true },
						asked.current.employeeIds,
					);
				},
				onCancel: () => { closeQuestion(); onFinished?.(); dismiss(); },
			});
		}
	}, [run?.id, run?.status]);

	const building = Boolean(starting || (run && (run.status === 'queued' || run.status === 'running')));

	const menu = (
		<Menu>
			<Menu.Item key="xlsx" onClick={() => ask('xlsx', 'Excel (.xlsx)')}>
				Excel (.xlsx)
			</Menu.Item>
			<Menu.Item key="csv" onClick={() => ask('csv', 'CSV')}>
				CSV
			</Menu.Item>
			{/* Only where the sections are separate places of work, not workstations. */}
			{perSection && (
				<>
					<Menu.Divider />
					<Menu.ItemGroup title="Un fichier par établissement (.zip)">
						<Menu.Item key="xlsx-sections" onClick={() => ask('xlsx', 'Excel (.xlsx), un fichier par établissement', true)}>
							Excel (.xlsx)
						</Menu.Item>
						<Menu.Item key="csv-sections" onClick={() => ask('csv', 'CSV, un fichier par établissement', true)}>
							CSV
						</Menu.Item>
					</Menu.ItemGroup>
				</>
			)}
			{silaeInstalled && (
				<>
					<Menu.Divider />
					<Menu.Item key="silae" onClick={() => ask('silae', 'SILAE')}>
						SILAE
					</Menu.Item>
				</>
			)}
		</Menu>
	);

	return (
		<>
			<Dropdown overlay={menu} trigger={['click']} disabled={disabled}>
				<Button icon={<DownloadOutlined />} loading={building}>
					{t('GLOBAL.EXPORT')}
				</Button>
			</Dropdown>
			<ExportRecipients
				title={choosing && `Exporter : ${choosing.label}`}
				employees={employees}
				onCancel={() => setChoosing(null)}
				onConfirm={(employeeIds) => {
					setChoosing(null);
					if (choosing) launch(choosing.format, choosing.split, undefined, employeeIds);
				}}
			/>
			<Modal
				title="Préparation de l’export"
				visible={building}
				width={560}
				footer={null}
				onCancel={dismiss}
				maskClosable={false}
				// Closing it ends the countdown with it, instead of leaving a timer ticking on a
				// dialog nobody can see for as long as the page stays open.
				destroyOnClose
			>
				<Preparing splitBySection={asked.current.split} startedAt={startedAt} />
			</Modal>
		</>
	);
};

export default ExportDropdown;
export type { IPayFranceExport };
