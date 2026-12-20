import AppContext from '@/pages/app/context';
import { openReportDownload } from '@/lib/reportDownload';
import { DownloadOutlined } from '@ant-design/icons';
import { Button, Table, Tag, Tooltip } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import styled from 'styled-components';
import { fetchExports } from '../api';
import { showPayrollError } from '../components/PayrollError';
import { IPayFranceExport, IPeriod } from '../types';

interface Props {
	className?: string;
	period: IPeriod;
	/** Bumped by the export button so a finished run appears without a reload. */
	refreshToken?: number;
}

const STATUS: Record<IPayFranceExport['status'], { label: string; color: string }> = {
	queued: { label: 'En attente', color: 'default' },
	running: { label: 'En préparation', color: 'processing' },
	needs_confirmation: { label: 'Arrêté, confirmation demandée', color: 'warning' },
	ready: { label: 'Prêt', color: 'success' },
	failed: { label: 'Échoué', color: 'error' },
};

const FORMATS: Record<string, string> = { xlsx: 'Excel', csv: 'CSV', silae: 'SILAE' };

/**
 * What was handed to payroll, and what was waived to produce it. A file is built away from the
 * screen that asked for it, so this is where it is found again: the browser may have been
 * closed, the mail may have been missed.
 */
const ExportsTab: React.FC<Props> = ({ className, period, refreshToken }) => {
	const {
		state: { activeDepartmentId, sections },
	} = useContext(AppContext);
	const [exports, setExports] = useState<IPayFranceExport[]>([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		if (!activeDepartmentId) return;
		setLoading(true);
		fetchExports(activeDepartmentId, period.id)
			.then(({ data }) => setExports(data.exports ?? []))
			.catch((error) => showPayrollError(error, 'Chargement des exports impossible'))
			.finally(() => setLoading(false));
	}, [activeDepartmentId, period.id, refreshToken]);

	const columns = [
		{
			title: 'Demandé le',
			dataIndex: 'created_at',
			key: 'created_at',
			render: (value: string | null) => (value ? moment(value).format('DD/MM/YYYY HH:mm') : '—'),
		},
		{
			title: 'Par',
			dataIndex: 'requested_by_name',
			key: 'requested_by_name',
			render: (value: string | null, row: IPayFranceExport) => value || `Utilisateur #${row.requested_by}`,
		},
		{
			title: 'Contenu',
			key: 'content',
			render: (_: unknown, row: IPayFranceExport) => {
				const store = sections.find((section) => String(section.id) === String(row.section_id))?.name;
				const picked = row.employee_ids?.length ?? 0;

				return (
					<span>
						{FORMATS[row.format] ?? row.format}
						{row.split_by_section && ' · un fichier par établissement'}
						{store && ' · ' + store}
						{picked > 0 && ` · ${picked} salarié${picked > 1 ? 's' : ''} choisi${picked > 1 ? 's' : ''}`}
					</span>
				);
			},
		},
		{
			title: 'État',
			key: 'status',
			render: (_: unknown, row: IPayFranceExport) => {
				const status = STATUS[row.status] ?? { label: row.status, color: 'default' };
				const detail = (row.messages ?? []).join('\n');

				return detail ? (
					<Tooltip overlayStyle={{ maxWidth: 420, whiteSpace: 'pre-line' }} title={detail}>
						<Tag color={status.color}>{status.label}</Tag>
					</Tooltip>
				) : (
					<Tag color={status.color}>{status.label}</Tag>
				);
			},
		},
		{
			title: 'Réserves',
			key: 'waivers',
			render: (_: unknown, row: IPayFranceExport) => {
				const waived = [
					row.acknowledged_leave && 'congés incomplets',
					row.acknowledged_inputs && 'saisies de paie manquantes',
				].filter(Boolean);

				// A file produced over a known gap says so here, long after the dialog is gone.
				return waived.length ? <Tag color="warning">Exporté malgré : {waived.join(', ')}</Tag> : <span>—</span>;
			},
		},
		{
			title: '',
			key: 'download',
			align: 'right' as const,
			render: (_: unknown, row: IPayFranceExport) =>
				row.status === 'ready' && row.download_url ? (
					<Button size="small" icon={<DownloadOutlined />} onClick={() => openReportDownload(row.download_url)}>
						Télécharger
					</Button>
				) : null,
		},
	];

	return (
		<div className={className}>
			<p className="scope">
				Chaque export est conservé : ce qui a été remis à la paie, quand, par qui, et ce qui a été passé outre
				pour le produire. Le fichier est aussi envoyé par e-mail à la personne qui l’a demandé.
			</p>
			<Table
				dataSource={exports}
				columns={columns}
				rowKey="id"
				loading={loading}
				size="small"
				pagination={false}
				locale={{ emptyText: 'Aucun export sur cette période.' }}
			/>
		</div>
	);
};

export default styled(ExportsTab)`
	.scope {
		margin: 0 0 12px;
		color: #6b7280;
		font-size: 12px;
	}
`;
