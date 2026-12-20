import AppContext from '@/pages/app/context';
import { Card, Spin, Switch, message } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { fetchConfig, updateConfig } from '../api';
import LeaveAlert from '../components/LeaveAlert';
import { showPayrollError } from '../components/PayrollError';

/**
 * Sections mean different things from one company to the next: a group of shops uses them for
 * its stores, a supermarket for its butchery, its checkouts and its unloading bay. Splitting a
 * payroll report by workstation makes no sense, so the establishment says once whether its
 * sections are separate places of work.
 */
const SectionSplitCard: React.FC = () => {
	const {
		state: { activeDepartmentId, sections },
	} = useContext(AppContext);
	const [enabled, setEnabled] = useState(false);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (!activeDepartmentId) return;
		setLoading(true);
		fetchConfig(activeDepartmentId)
			.then(({ data }) => setEnabled(Boolean(data?.config?.split_by_section)))
			.catch((error) => showPayrollError(error, 'Chargement du réglage impossible'))
			.finally(() => setLoading(false));
	}, [activeDepartmentId]);

	const save = (checked: boolean) => {
		if (!activeDepartmentId) return;
		setSaving(true);
		updateConfig(activeDepartmentId, { split_by_section: checked })
			.then(() => {
				setEnabled(checked);
				message.success(checked ? 'Les rapports suivent désormais la section choisie' : 'Les rapports couvrent tout l’établissement');
			})
			.catch((error) => showPayrollError(error, 'Enregistrement du réglage impossible'))
			.finally(() => setSaving(false));
	};

	if (loading) return <Spin />;

	return (
		<Card title="Découper les rapports par section" style={{ marginBottom: 24 }}>
			<LeaveAlert
				type="info"
				showIcon
				style={{ marginBottom: 16 }}
				message="À activer seulement si vos sections sont des lieux de travail distincts."
				description="Certaines entreprises utilisent les sections pour leurs magasins, d’autres pour la boucherie, les caisses ou le déchargement. Un rapport de paie par poste de travail n’aurait pas de sens, donc rien n’est découpé tant que ce réglage est désactivé."
			/>
			<div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
				<Switch checked={enabled} loading={saving} onChange={save} />
				<span>
					{enabled
						? 'La section choisie dans l’en-tête est lue comme un établissement à part : heures, absences, primes, repas, congés, repos et exports ne couvrent que celle-ci.'
						: 'Quelle que soit la section choisie dans l’en-tête, les rapports et les exports couvrent tout l’établissement.'}
				</span>
			</div>
			{enabled && sections.length === 0 && (
				<LeaveAlert
					type="warning"
					showIcon
					style={{ marginTop: 16 }}
					message="Aucune section n’est définie sur cet établissement."
					description="Le réglage est sans effet tant qu’il n’y a pas de section à choisir dans l’en-tête."
				/>
			)}
		</Card>
	);
};

export default SectionSplitCard;
