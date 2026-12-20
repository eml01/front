import AppContext from '@/pages/app/context';
import { DownloadOutlined, DownOutlined } from '@ant-design/icons';
import { Button, DatePicker, Dropdown, Form, Input, InputNumber, Menu, Modal, Select, Table, Tooltip } from 'antd';
import { ColumnGroupType, ColumnType } from 'antd/lib/table';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import { fetchRestBalances, fetchRestHistory, fetchRestStatements, prepareRest, saveRestMovement } from '../api';
import EmployeeCell from '../components/EmployeeCell';
import EmployeeSearchBar from '../components/EmployeeSearchBar';
import LeaveAlert from '../components/LeaveAlert';
import { showPayrollError } from '../components/PayrollError';
import { compareNumbers, payrollNumber } from '../format';
import { getEmployeeName, IPeriod } from '../types';
import { useEmployeeSearch } from '../hooks';

const COUNTERS = [
	{
		key: 'rcr' as const,
		title: 'Repos de remplacement',
		help: 'Heures supplémentaires réglées en repos au lieu d’être payées. Le repos se calcule sur l’heure majorée.',
	},
	{
		key: 'cor' as const,
		title: 'Contrepartie obligatoire',
		help: 'Repos dû en plus, pour les heures effectuées au-delà du contingent annuel. 50 % jusqu’à 20 salariés, 100 % au-delà.',
	},
];

const MEASURES = [['credited', 'Acquis'], ['taken', 'Pris'], ['balance', 'Solde']] as const;

const SETTLEMENTS: Record<string, string> = {
	paid: 'Les heures supplémentaires sont payées : aucun repos de remplacement n’est crédité.',
	rest: 'Les heures supplémentaires sont remplacées par du repos, base et majoration comprises.',
	premium_rest: 'La base des heures supplémentaires est payée, seule la majoration est convertie en repos.',
};

const Wrapper = styled.div`
	.employee-header {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
	}

	.employee-header-search {
		width: 100%;
		font-weight: 400;
		text-align: left;
		cursor: auto;
	}

	.counter-title {
		display: flex;
		flex-direction: column;
		align-items: center;
		line-height: 1.3;
	}

	.ant-table-thead > tr > th.counter-rcr {
		background: #eff6ff;
		color: #1e3a5f;
	}

	.ant-table-thead > tr > th.counter-cor {
		background: #fef6ee;
		color: #92400e;
	}

	.ant-table-tbody > tr > td.counter-rcr {
		background: #fafcff;
	}

	.ant-table-tbody > tr > td.counter-cor {
		background: #fffcf8;
	}

	.due-late {
		color: #b91c1c;
		font-weight: 600;
	}

	.no-deadline {
		color: #d1d5db;
	}

	.counter-start {
		border-left: 2px solid #bfdbfe;
	}

	.counter-cor.counter-start {
		border-left-color: #fcd9a8;
	}
`;

/** Hours owed as rest for the overtime of the report, and what is left of the annual quota. */
export default function RestTab({ period, calculating = false }: { period: IPeriod; calculating?: boolean }) {
	const {
		state: { activeDepartmentId, activeSection },
	} = useContext(AppContext);
	const router = useHistory();
	const { url } = useRouteMatch();
	const parentUrl = url.replace(/\/rest$/, '');
	const department = activeDepartmentId || '';
	const [balances, setBalances] = useState<Record<string, any>>({});
	const [settlement, setSettlement] = useState<any>(null);
	const [issues, setIssues] = useState<string[]>([]);
	const [deadlines, setDeadlines] = useState<Record<string, any>>({});
	const [shared, setShared] = useState<number[]>([]);
	const [loading, setLoading] = useState(false);
	const [employee, setEmployee] = useState<number | null>(null);
	const [history, setHistory] = useState<any[] | null>(null);
	const [busy, setBusy] = useState(false);
	const [downloading, setDownloading] = useState(false);
	const [search, setSearch] = useEmployeeSearch();
	const [form] = Form.useForm();

	const load = async () => {
		if (!department || calculating) return;
		setLoading(true);
		try {
			// Reading never moves a counter; a draft report the user may prepare is brought up to
			// date with the overtime of the year and the recoveries taken in the planning.
			let { data } = await fetchRestBalances(department, period.id);
			if (period.status === 'draft' && data.can_prepare) {
				({ data } = await prepareRest(department, period.id));
			}
			setBalances(data.balances || {});
			setDeadlines(data.deadlines || {});
			setSettlement(data.settlement || null);
			setIssues(data.issues || []);
			setShared(data.shared_employee_ids || []);
		} catch (error) {
			showPayrollError(error, 'Chargement des repos impossible');
		} finally {
			setLoading(false);
		}
	};
	useEffect(() => { load(); }, [department, activeSection, period.id, period.status, calculating]);
	useEffect(() => {
		// Coming back from the planning refreshes what was taken there.
		const refresh = () => { if (employee === null) load(); };
		window.addEventListener('focus', refresh);
		return () => window.removeEventListener('focus', refresh);
	}, [department, activeSection, period.id, period.status, calculating, employee]);

	const term = search.trim().toLowerCase();
	const rows = (period.worked_hours || []).map((row) => {
		const name = getEmployeeName(row.employee, period.start_date, period.end_date);
		const summary = settlement?.employees?.[row.employee_id];
		return {
			key: row.employee_id,
			employee_id: row.employee_id,
			name: name.fullName,
			firstname: name.firstname,
			lastname: name.lastname,
			category: name.category,
			contingent_used: summary?.contingent_used,
			contingent_left: summary?.contingent_left,
			deadlines: deadlines[row.employee_id] || {},
			...(balances[row.employee_id] || {}),
		};
	}).filter((row) => term === '' || row.name.toLowerCase().includes(term));

	const openMovement = (employeeId: number) => {
		setEmployee(employeeId);
		form.resetFields();
		form.setFieldsValue({
			kind: 'rcr',
			year: Number(moment(period.start_date).format('YYYY')),
			hours: 0,
			date: moment(period.end_date),
		});
	};

	const saveMovement = (values: any) => {
		if (employee == null) return;
		setBusy(true);
		saveRestMovement(department, employee, { ...values, date: values.date?.format('YYYY-MM-DD') })
			.then(() => {
				setEmployee(null);
				load();
			})
			.catch((error) => showPayrollError(error, 'Enregistrement du repos impossible'))
			.finally(() => setBusy(false));
	};

	const overdue = Object.values(deadlines).filter((kinds: any) =>
		Object.values(kinds).some((deadline: any) => deadline?.overdue),
	);

	/** The annex the employer has to hand over with the payslip (D3171-11, D3171-12). */
	const downloadStatements = (split: boolean) => {
		setDownloading(true);
		fetchRestStatements(department, period.id, split)
			.then(({ data }) => {
				const type = split ? 'application/zip' : 'application/pdf';
				const url = window.URL.createObjectURL(new Blob([data], { type }));
				const link = document.createElement('a');
				link.href = url;
				link.download = `annexe-repos-${moment(period.start_date).format('MM-YYYY')}${split ? '-par-salarie.zip' : '.pdf'}`;
				document.body.appendChild(link);
				link.click();
				link.remove();
				window.URL.revokeObjectURL(url);
			})
			.catch((error) => showPayrollError(error, 'Téléchargement de l’annexe impossible'))
			.finally(() => setDownloading(false));
	};

	const columns: (ColumnGroupType<any> | ColumnType<any>)[] = [
		{
			title: (
				<div className="employee-header">
					<span>Salarié</span>
					<span className="employee-header-search" onClick={(event) => event.stopPropagation()}>
						<EmployeeSearchBar value={search} onChange={setSearch} width="100%" size="small" />
					</span>
				</div>
			),
			dataIndex: 'name',
			key: 'name',
			fixed: 'left' as const,
			width: 260,
			sorter: (a: any, b: any) => String(a.name).localeCompare(String(b.name), 'fr'),
			render: (_: any, row: any) => (
				<EmployeeCell
					employeeId={row.employee_id}
					name={row.name}
					firstname={row.firstname}
					lastname={row.lastname}
					category={row.category}
					shared={Boolean(activeSection) && shared.includes(row.employee_id)}
					onOpen={() => router.push(`${parentUrl}/employee/${row.employee_id}`)}
				/>
			),
		},
		...COUNTERS.map(({ key, title, help }) => ({
			title: (
				<Tooltip title={help}>
					<span className="counter-title">{title}</span>
				</Tooltip>
			),
			key,
			className: `counter-${key} counter-start`,
			children: [
				...MEASURES.map(([field, label], index) => ({
					title: label,
					key: `${key}-${field}`,
					className: `counter-${key}${index === 0 ? ' counter-start' : ''}`,
					sorter: (a: any, b: any) => compareNumbers(a[key]?.[field], b[key]?.[field]),
					render: (_: any, row: any) => payrollNumber(row[key]?.[field]),
				})),
				{
					title: (
						<Tooltip title="Le droit s’ouvre dès 7 heures de repos, et se prend dans les deux mois qui suivent. Passé ce délai le repos reste dû : l’employeur doit en demander la prise.">
							<span>À prendre avant</span>
						</Tooltip>
					),
					key: `${key}-due`,
					className: `counter-${key}`,
					sorter: (a: any, b: any) =>
						String(a.deadlines?.[key]?.due_at ?? '').localeCompare(String(b.deadlines?.[key]?.due_at ?? '')),
					render: (_: any, row: any) => {
						const deadline = row.deadlines?.[key];
						if (!deadline) return <span className="no-deadline">—</span>;
						return (
							<span className={deadline.overdue ? 'due-late' : undefined}>
								{moment(deadline.due_at).format('DD/MM/YYYY')}
							</span>
						);
					},
				},
			],
		})),
		...(settlement
			? [
					{
						title: (
							<Tooltip title={`Contingent annuel de ${settlement.contingent} heures. Les heures intégralement remplacées par du repos ne s’y imputent pas.`}>
								<span>Contingent utilisé</span>
							</Tooltip>
						),
						key: 'contingent_used',
						sorter: (a: any, b: any) => compareNumbers(a.contingent_used, b.contingent_used),
						render: (_: any, row: any) => payrollNumber(row.contingent_used),
					},
					{
						title: 'Contingent restant',
						key: 'contingent_left',
						sorter: (a: any, b: any) => compareNumbers(a.contingent_left, b.contingent_left),
						render: (_: any, row: any) => payrollNumber(row.contingent_left),
					},
			  ]
			: []),
		{
			title: 'Actions',
			key: 'actions',
			fixed: 'right' as const,
			width: 120,
			render: (_: any, row: any) => (
				<Dropdown
					trigger={['click']}
					overlay={
						<Menu style={{ maxWidth: 340 }}>
							<Menu.Item
								key="movement"
								disabled={period.status !== 'draft'}
								onClick={() => openMovement(row.employee_id)}
								style={{ height: 'auto', lineHeight: 1.4, padding: '8px 12px', whiteSpace: 'normal' }}
							>
								<div style={{ fontWeight: 600 }}>Mouvement</div>
								<div style={{ fontSize: 11, color: '#8c8c8c' }}>
									Enregistrer un repos effectivement pris par le salarié, ou corriger une saisie.
								</div>
							</Menu.Item>
							<Menu.Item
								key="history"
								onClick={() =>
									fetchRestHistory(department, row.employee_id)
										.then(({ data }) => setHistory(data.movements))
										.catch((error) => showPayrollError(error, 'Chargement de l’historique impossible'))
								}
								style={{ height: 'auto', lineHeight: 1.4, padding: '8px 12px', whiteSpace: 'normal' }}
							>
								<div style={{ fontWeight: 600 }}>Historique</div>
								<div style={{ fontSize: 11, color: '#8c8c8c' }}>
									Consulter les repos crédités par chaque rapport et les repos pris.
								</div>
							</Menu.Item>
						</Menu>
					}
				>
					<Button size="small">
						Actions <DownOutlined />
					</Button>
				</Dropdown>
			),
		},
	];

	return (
		<Wrapper>
			{settlement && (
				<LeaveAlert
					type="info"
					showIcon
					message={SETTLEMENTS[settlement.settlement] ?? SETTLEMENTS.paid}
					description={
					settlement.settlement === 'paid'
						? `Un tiret signifie qu’il n’y a rien à ce compteur, ce qui est normal quand les heures supplémentaires sont payées : il n’y a rien à faire ici. Seule la contrepartie obligatoire peut s’y ajouter, au-delà du contingent annuel de ${settlement.contingent} heures. Pour remplacer le paiement par du repos, changez le règlement des heures supplémentaires dans la configuration de l’établissement. Les heures complémentaires des temps partiels ne sont ni converties en repos ni imputées sur le contingent.`
						: `Contingent annuel retenu : ${settlement.contingent} heures. Un tiret signifie qu’il n’y a rien à ce compteur. Les heures complémentaires des temps partiels ne sont ni converties en repos ni imputées sur le contingent.`
				}
				/>
			)}
			{period.status !== 'draft' && (
				<LeaveAlert type="info" showIcon message="Repos enregistrés à la clôture du rapport." />
			)}
			{overdue.length > 0 && (
				<LeaveAlert
					type="warning"
					showIcon
					message={overdue.length + ' salarié(s) ont un repos à prendre depuis plus de deux mois'}
					description="Le droit s’ouvre dès 7 heures de repos et se prend dans les deux mois. Passé ce délai le repos n’est pas perdu : c’est à l’employeur de demander qu’il soit pris. Pensez aussi au document annexé au bulletin qui informe le salarié de ses heures et de ce délai."
				/>
			)}
			{issues.length > 0 && (
				<LeaveAlert
					type="warning"
					showIcon
					message={issues.length + ' salarié(s) nécessitent une information'}
					description={issues.join('\n\n')}
					style={{ whiteSpace: 'pre-line' }}
				/>
			)}
			<Dropdown
				trigger={['click']}
				overlay={
					<Menu style={{ maxWidth: 360 }}>
						<Menu.Item
							key="single"
							onClick={() => downloadStatements(false)}
							style={{ height: 'auto', lineHeight: 1.4, padding: '8px 12px', whiteSpace: 'normal' }}
						>
							<div style={{ fontWeight: 600 }}>Un seul PDF</div>
							<div style={{ fontSize: 11, color: '#8c8c8c' }}>Une page par salarié, pour relire l’ensemble.</div>
						</Menu.Item>
						<Menu.Item
							key="split"
							onClick={() => downloadStatements(true)}
							style={{ height: 'auto', lineHeight: 1.4, padding: '8px 12px', whiteSpace: 'normal' }}
						>
							<div style={{ fontWeight: 600 }}>Un fichier par salarié (.zip)</div>
							<div style={{ fontSize: 11, color: '#8c8c8c' }}>
								Nommé avec la période et le matricule de paie quand il est renseigné, pour joindre chaque annexe à son bulletin.
							</div>
						</Menu.Item>
					</Menu>
				}
			>
				<Button icon={<DownloadOutlined />} loading={downloading} style={{ marginBottom: 16 }}>
					Annexe au bulletin de paie <DownOutlined />
				</Button>
			</Dropdown>
			<Table
				bordered
				loading={loading || calculating}
				dataSource={rows}
				pagination={{ defaultPageSize: 20 }}
				scroll={{ x: 1200 }}
				columns={columns}
			/>
			<Modal
				title="Repos pris ou correction"
				visible={employee != null}
				onCancel={() => setEmployee(null)}
				onOk={() => form.submit()}
				confirmLoading={busy}
			>
				<Form form={form} layout="vertical" onFinish={saveMovement}>
					<Form.Item name="kind" label="Compteur" rules={[{ required: true }]}>
						<Select
							options={[
								{ value: 'rcr', label: 'Repos de remplacement' },
								{ value: 'cor', label: 'Contrepartie obligatoire en repos' },
							]}
						/>
					</Form.Item>
					<Form.Item name="year" label="Année d’acquisition" rules={[{ required: true }]}>
						<InputNumber min={2000} max={2100} style={{ width: '100%' }} />
					</Form.Item>
					<Form.Item
						name="source"
						label="Référence stable du repos (réutiliser pour corriger)"
						rules={[{ required: true }]}
					>
						<Input />
					</Form.Item>
					<Form.Item name="hours" label="Heures prises — 0 pour annuler" rules={[{ required: true }]}>
						<InputNumber min={0} style={{ width: '100%' }} />
					</Form.Item>
					<Form.Item name="date" label="Date d’effet" rules={[{ required: true }]}>
						<DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
					</Form.Item>
					<Form.Item name="reason" label="Motif" rules={[{ required: true }]}>
						<Input.TextArea />
					</Form.Item>
				</Form>
			</Modal>
			<Modal
				title="Historique des repos"
				visible={history !== null}
				onCancel={() => setHistory(null)}
				footer={null}
				width={850}
			>
				<Table
					rowKey="id"
					dataSource={history || []}
					columns={[
						{ title: 'Date', dataIndex: 'effective_date', render: (value: string) => moment(value).format('DD/MM/YYYY') },
						{ title: 'Année', dataIndex: 'year' },
						{
							title: 'Compteur',
							dataIndex: 'kind',
							render: (value: string) => (value === 'cor' ? 'Contrepartie obligatoire' : 'Repos de remplacement'),
						},
						{ title: 'Heures', dataIndex: 'quantity', render: (value: any) => payrollNumber(value) },
						{ title: 'Motif', dataIndex: 'reason' },
					]}
				/>
			</Modal>
		</Wrapper>
	);
}
