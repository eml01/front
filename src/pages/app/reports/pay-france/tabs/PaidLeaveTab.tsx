import AppContext from '@/pages/app/context';
import { showPayrollError } from '../components/PayrollError';
import EmployeeCell from '../components/EmployeeCell';
import EmployeeSearchBar from '../components/EmployeeSearchBar';
import LeaveAlert from '../components/LeaveAlert';
import ManualEntriesFlag from '../components/ManualEntriesFlag';
import LeaveSyncIssues, { LeaveSyncIssue } from '../components/LeaveSyncIssues';
import { DownOutlined } from '@ant-design/icons';
import { Button, DatePicker, Dropdown, Form, Input, InputNumber, Menu, Modal, Popconfirm, Select, Table, Tooltip } from 'antd';
import { ColumnGroupType, ColumnType } from 'antd/lib/table';
import moment from 'moment';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import { prepareLeave, fetchReportInputs, saveReportInputs, fetchLeaveBalances, fetchLeavePolicy, saveLeavePolicy, saveLeaveOpening, saveLeaveMovement, fetchLeaveHistory } from '../api';
import { compareNumbers, payrollNumber } from '../format';
import { recordedOpening, referencePeriodChoices } from '../referencePeriods';
import { describeTaken, TAKEN_ORDER, takenBreakdown } from '../leaveTaken';
import { getEmployeeName, IPeriod, MONTHS } from '../types';
import { useEmployeeSearch } from '../hooks';

// The two counters shown side by side. N-1 is consumed before N.
const buckets = [
    { key: 'n1' as const, title: 'N-1', help: 'Droits de la période d’acquisition précédente. Ils se consomment avant ceux de N.' },
    { key: 'n' as const, title: 'N', help: 'Droits de la période d’acquisition en cours.' },
];
const measures = [['acquired', 'Acquis'], ['taken', 'Pris'], ['reserved', 'Réservés'], ['balance', 'Solde']] as const;

const MOVEMENTS: Record<string, string> = {
    accrual: 'Acquisition', opening: 'Solde de départ', adjustment: 'Régularisation',
    consumption: 'Congé pris', reservation: 'Congé réservé',
};

/** The ledger stores machine keys; the history has to read like a payroll statement. */
const describeMovement = (row: any): string => {
    const source = String(row.source_key ?? '');
    const separator = source.indexOf(':');
    const prefix = separator === -1 ? source : source.slice(0, separator);
    const detail = separator === -1 ? '' : source.slice(separator + 1);
    if (prefix === 'accrual') {
        const [year, month] = detail.split('-');
        return `Acquisition de ${(MONTHS[Number(month) - 1] ?? detail).toLowerCase()} ${year}`;
    }
    if (prefix === 'opening') {
        return detail === 'taken' ? 'Solde de départ, jours déjà pris' : 'Solde de départ, droits acquis';
    }
    if (prefix === 'planning') {
        return `${row.kind === 'reservation' ? 'Congé réservé' : 'Congé pris'} au planning du ${moment(detail).format('DD/MM/YYYY')}`;
    }
    if (prefix === 'request') {
        return `${MOVEMENTS[row.kind] ?? row.kind} saisi à la main`;
    }
    return MOVEMENTS[row.kind] ?? source;
};

/** Form pickers hand back a moment; the API speaks ISO. */
const isoDate = (value: any) => value?.format ? value.format('YYYY-MM-DD') : value;

/** Tints each counter so N-1 and N read as two separate blocks. */
const Wrapper = styled.div`
    .bucket-title {
        display: flex;
        flex-direction: column;
        align-items: center;
        line-height: 1.3;
    }

    .bucket-range {
        font-size: 11px;
        font-weight: 400;
        color: #6b7280;
        white-space: nowrap;
    }

    .taken-cell {
        cursor: help;
        border-bottom: 1px dotted currentColor;
    }
    .expired-days {
        color: #b45309;
    }

    .row-actions {
        display: flex;
        align-items: center;
        gap: 8px;
    }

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

    /* The salarié header is two rows tall: keep its sorter beside the label. */
    .ant-table-thead > tr > th.ant-table-cell-fix-left .ant-table-column-sorters {
        align-items: flex-start;
    }

    .ant-table-thead > tr > th.bucket-n1 {
        background: #eff6ff;
        color: #1e3a5f;
    }

    .ant-table-thead > tr > th.bucket-n {
        background: #ecfdf5;
        color: #065f46;
    }

    .ant-table-tbody > tr > td.bucket-n1 {
        background: #fafcff;
    }

    .ant-table-tbody > tr > td.bucket-n {
        background: #f7fdfa;
    }

    .ant-table-tbody > tr.ant-table-row:hover > td.bucket-n1 {
        background: #eef5ff;
    }

    .ant-table-tbody > tr.ant-table-row:hover > td.bucket-n {
        background: #ecfbf4;
    }

    .bucket-start {
        border-left: 2px solid #bfdbfe;
    }

    .bucket-n.bucket-start {
        border-left-color: #a7e8cd;
    }
`;

export default function PaidLeaveTab({ period, calculating = false }: { period: IPeriod; calculating?: boolean }) {
    const { state: { activeDepartmentId, activeSection } } = useContext(AppContext);
    const router = useHistory();
    const { url } = useRouteMatch();
    const parentUrl = url.replace(/\/leave$/, '');
    const [balances, setBalances] = useState<Record<string, any>>({});
    const [policy, setPolicy] = useState<any>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [syncIssues, setSyncIssues] = useState<LeaveSyncIssue[]>([]);
    const [loading, setLoading] = useState(false);
    const [canPrepare, setCanPrepare] = useState(true);
    const requestVersion = useRef(0);
    const [employee, setEmployee] = useState<number | null>(null);
    const [mode, setMode] = useState<'opening' | 'movement' | 'report'>('opening');
    // The period drives what the dialog shows and whether there is a balance to take back.
    const [openingPeriod, setOpeningPeriod] = useState<string | undefined>(undefined);
    const [history, setHistory] = useState<any[] | null>(null);
    const [search, setSearch] = useEmployeeSearch();
    const [referencePeriods, setReferencePeriods] = useState<Record<string, any> | null>(null);
    const [shared, setShared] = useState<number[]>([]);
    const [entryForm] = Form.useForm();
    const openingPeriodsFor = (id: number | null) => referencePeriodChoices(policy, id === null ? undefined : balances[id]?.manual);
    const openingPeriods = openingPeriodsFor(employee);
    const department = activeDepartmentId || '';
    const load = async () => {
        if (!department || calculating) return;
        const version = ++requestVersion.current;
        setLoading(true);
        setError('');
        try {
            const { data } = await fetchLeavePolicy(department);
            if (version !== requestVersion.current) return;
            setPolicy(data.policy);
            setCanPrepare(data.can_prepare !== false);
            if (!data.policy) { setBalances({}); setSyncIssues([]); return; }
            const automatic = period.status === 'draft' && data.can_prepare !== false;
            const { data: result } = await (automatic
                ? prepareLeave(department, period.id)
                : fetchLeaveBalances(department, period.id));
            if (version !== requestVersion.current) return;
            setBalances(result.balances || {});
            setSyncIssues(result.issues || []);
            setReferencePeriods(result.reference_periods || null);
            setShared(result.shared_employee_ids || []);
        } catch (e) {
            if (version !== requestVersion.current) return;
            setError('La mise à jour des congés n’a pas abouti. Réessayez pour afficher des compteurs à jour.');
            showPayrollError(e, 'Mise à jour des congés impossible');
        } finally {
            if (version === requestVersion.current) setLoading(false);
        }
    };
    useEffect(() => {
        setSyncIssues([]);
        setBalances({});
        setPolicy(null);
        setReferencePeriods(null);
        setShared([]);
        load();
        return () => { requestVersion.current += 1; };
    }, [department, activeSection, period.id, period.status, calculating]);
    useEffect(() => {
        // Coming back from the settings page, or from the planning, refreshes the counters.
        const refresh = () => { if (employee === null) load(); };
        window.addEventListener('focus', refresh);
        return () => window.removeEventListener('focus', refresh);
    }, [department, activeSection, period.id, period.status, calculating, employee]);
    /** First day of the acquisition period this report belongs to. */
    const referenceStart = (month?: number) => {
        const start = moment(period.end_date).month((month || 6) - 1).startOf('month');
        return start.isAfter(moment(period.end_date), 'day') ? start.subtract(1, 'year') : start;
    };
    const term = search.trim().toLowerCase();
    const rows = (period.worked_hours || []).map((row) => {
        const employeeName = getEmployeeName(row.employee, period.start_date, period.end_date);
        return {
            key: row.employee_id, employee_id: row.employee_id, name: employeeName.fullName,
            firstname: employeeName.firstname, lastname: employeeName.lastname, category: employeeName.category,
            ...(balances[row.employee_id] || {}),
        };
    }).filter((row) => !term || String(row.name).toLowerCase().includes(term));
    const showEntry = (id: number, nextMode: 'opening' | 'movement' | 'report') => {
        setEmployee(id); setMode(nextMode); entryForm.resetFields();
        // One solde de départ per salarié, on N-1 or on the period under way at the takeover.
        // The dialog opens on the one it stands on, so it is corrected rather than doubled.
        const manual = balances[id]?.manual;
        const choices = openingPeriodsFor(id);
        const start = choices.find((choice) => recordedOpening(manual, choice.value))?.value ?? choices[0]?.value;
        const already = recordedOpening(manual, start);
        setOpeningPeriod(start);
        entryForm.setFieldsValue({ reference_start: start, acquired: already?.acquired ?? 0, taken: already?.taken ?? 0, kind: 'consumption', date: moment(period.end_date) });
        if (already) entryForm.setFieldsValue({ reason: already.reason });
        if (nextMode === 'report') {
            entryForm.setFieldsValue({ manual_out: 0, advances: 0, transport: 0 });
            fetchReportInputs(department, period.id, id).then(({ data }) => entryForm.setFieldsValue(data.inputs)).catch((e) => showPayrollError(e, "Chargement des compléments Excel impossible"));
        }

    };
    const saveEntry = (values: any) => {
        if (employee == null) return;
        setBusy(true);
        const payload = { ...values, reference_start: isoDate(values.reference_start), date: isoDate(values.date) };
        const operation = mode === 'report' ? saveReportInputs(department, period.id, employee, values) : mode === 'opening' ? saveLeaveOpening(department, employee, payload) : saveLeaveMovement(department, employee, payload);
        operation.then(() => { setEmployee(null); load(); }).catch((e) => showPayrollError(e, "Enregistrement des droits ou compléments impossible")).finally(() => setBusy(false));
    };
    // Each action carries what it does: these four words alone do not say it.
    const rowActions = (employeeId: number) => {
        const writable = Boolean(policy) && period.status === 'draft' && canPrepare && !loading;
        return [
            {
                key: 'opening', label: 'Solde de départ', disabled: !writable,
                help: 'Reprendre les jours acquis et déjà pris du dernier bulletin de paie. Un seul par salarié, sur la période d’acquisition en cours au démarrage ou sur la précédente.',
                run: () => showEntry(employeeId, 'opening'),
            },
            {
                key: 'movement', label: 'Mouvement', disabled: !writable,
                help: 'Enregistrer, corriger ou annuler à la main une prise ou une réservation de congés, avec son motif.',
                run: () => showEntry(employeeId, 'movement'),
            },
            {
                key: 'report', label: 'Compléments Excel', disabled: period.status !== 'draft',
                help: 'Saisir ce que Shyfter ne calcule pas et que le rapport Excel attend : compteur de départ, sorties, salaire, avances, transport.',
                run: () => showEntry(employeeId, 'report'),
            },
            {
                key: 'history', label: 'Historique', disabled: false,
                help: 'Consulter tous les mouvements du salarié : acquisitions, prises, réservations, corrections et annulations.',
                run: () => fetchLeaveHistory(department, employeeId)
                    .then(({ data }) => setHistory(data.movements))
                    .catch((e) => showPayrollError(e, "Chargement de l’historique impossible")),
            },
        ];
    };
    const columns: (ColumnGroupType<any> | ColumnType<any>)[] = [
        {
            // The header spans both rows: the empty half above the label holds the search.
            title: <div className="employee-header">
                <span>Salarié</span>
                <span className="employee-header-search" onClick={(event) => event.stopPropagation()}>
                    <EmployeeSearchBar value={search} onChange={setSearch} width="100%" size="small" />
                </span>
            </div>,
            dataIndex: 'name', key: 'name', fixed: 'left' as const, width: 280,
            sorter: (a: any, b: any) => String(a.name).localeCompare(String(b.name), 'fr'),
            render: (_: any, row: any) => <EmployeeCell
                employeeId={row.employee_id} name={row.name} firstname={row.firstname}
                lastname={row.lastname} category={row.category}
                shared={Boolean(activeSection) && shared.includes(row.employee_id)}
                onOpen={() => router.push(`${parentUrl}/employee/${row.employee_id}`)}
            />,
        },
        ...buckets.map(({ key, title, help }) => ({
            title: <Tooltip title={help}>
                <span className="bucket-title">
                    {title}
                    {referencePeriods?.[key] && <span className="bucket-range">
                        {moment(referencePeriods[key].start).format('DD/MM/YYYY')} au {moment(referencePeriods[key].end).format('DD/MM/YYYY')}
                        {referencePeriods[key].expires_at && <>, à prendre avant le {moment(referencePeriods[key].expires_at).format('DD/MM/YYYY')}</>}
                    </span>}
                </span>
            </Tooltip>,
            key, className: `bucket-${key} bucket-start`,
            children: measures.map(([field, label], index) => ({
                title: label, key: `${key}-${field}`,
                className: `bucket-${key}${index === 0 ? ' bucket-start' : ''}`,
                sorter: (a: any, b: any) => compareNumbers(a[key]?.[field], b[key]?.[field]),
                render: (_: any, row: any) => {
                    const value = payrollNumber(row[key]?.[field], 'À initialiser');
                    // One "Pris" mixes the payslip, the planning and the hand: the cell says which.
                    const from = field === 'taken'
                        ? describeTaken(takenBreakdown(row[key]?.taken, row.manual, referencePeriods?.[key]?.start, period.end_date))
                        : null;

                    return from
                        ? <Tooltip title={<><div>{from}</div><div style={{ marginTop: 4, opacity: 0.8 }}>{TAKEN_ORDER}</div></>}><span className="taken-cell">{value}</span></Tooltip>
                        : value;
                },
            })),
        })),
        {
            title: 'Reports antérieurs', key: 'older',
            sorter: (a: any, b: any) => compareNumbers(a.older?.balance, b.older?.balance),
            render: (_: any, row: any) => payrollNumber(row.older?.balance, 'À initialiser'),
        },
        ...(rows.some((row: any) => Number(row.expired ?? 0) > 0.0000001) ? [{
            title: <Tooltip title="Droits dont la période de prise est close. Ils ne sont plus utilisables et ne sont pas retirés des compteurs.">
                <span>Périmés</span>
            </Tooltip>,
            key: 'expired',
            sorter: (a: any, b: any) => compareNumbers(a.expired, b.expired),
            render: (_: any, row: any) => <span className="expired-days">{payrollNumber(row.expired)}</span>,
        }] : []),
        {
            title: 'Disponible', dataIndex: 'available', key: 'available',
            sorter: (a: any, b: any) => compareNumbers(a.available, b.available),
            render: (value: any) => payrollNumber(value),
        },
        {
            title: 'Actions', key: 'actions', fixed: 'right' as const, width: 150,
            render: (_: any, row: any) => <div className="row-actions">
                <ManualEntriesFlag entries={row.manual} />
                <Dropdown trigger={['click']} overlay={
                <Menu style={{ maxWidth: 340 }}>
                    {rowActions(row.employee_id).map((action) => <Menu.Item
                        key={action.key} disabled={action.disabled} onClick={action.run}
                        style={{ height: 'auto', lineHeight: 1.4, padding: '8px 12px', whiteSpace: 'normal' }}
                    >
                        <div style={{ fontWeight: 600 }}>{action.label}</div>
                        <div style={{ fontSize: 11, color: '#8c8c8c' }}>{action.help}</div>
                    </Menu.Item>)}
                </Menu>
            }>
                    <Button size="small">Actions <DownOutlined /></Button>
                </Dropdown>
            </div>,
        },
    ];
    return <Wrapper>
        {error && <Button style={{ marginBottom: 16 }} loading={loading} onClick={load}>Réessayer</Button>}
        {!policy && !loading && <LeaveAlert type="info" showIcon message="Le suivi des congés n’est pas encore activé pour cet établissement."
            description="Ouvrez Réglages > RH > Règles de congés payés pour le paramétrer une seule fois. Les réglages sont conservés pour tous les salariés et toutes les périodes ; les soldes de départ se saisissent ensuite ici, salarié par salarié." />}
        {/* Counters quietly keeping themselves up to date is not worth a banner: only a closed
            period, a calculation in progress or a read-only access need saying. */}
        {policy && (period.status !== 'draft' || loading || !canPrepare) && <LeaveAlert type="info" showIcon
            message={period.status !== 'draft' ? 'Compteurs enregistrés à la clôture du rapport.' : loading ? 'Mise à jour automatique des congés…' : 'Consultation des compteurs de congés.'}
            description={period.status === 'draft' ? 'Les droits des mois terminés et les congés approuvés du planning sont pris en compte à l’ouverture de cet onglet et avant l’export. Les réglages sont communs à toutes les périodes de cet établissement.' : undefined} />}
        {error && <LeaveAlert type="error" message={error} />}
        {syncIssues.length > 0 && <LeaveAlert type="warning" showIcon
            message={syncIssues.length + ' salarié(s) nécessitent une information'}
            description="Les autres salariés ont été mis à jour automatiquement. Les compteurs des dossiers incomplets restent inchangés. Corrigez les informations indiquées, puis revenez dans cet onglet. L’export complet attendra ces corrections."
            action={<Button size="small" onClick={() => Modal.info({ title: 'Que faut-il compléter ?', width: 800, okText: 'Fermer', content: <LeaveSyncIssues issues={syncIssues} /> })}>Voir quoi faire</Button>}
        />}
        <Table bordered loading={loading || calculating} dataSource={rows} pagination={{ defaultPageSize: 20 }} scroll={{ x: 1300 }} columns={columns} />
        <Modal title={mode === 'report' ? 'Compléments du rapport Excel' : mode === 'opening' ? 'Solde de départ du salarié' : 'Prise, réservation ou annulation'} visible={employee != null} onCancel={() => setEmployee(null)} footer={[
            mode === 'opening' && recordedOpening(balances[employee as number]?.manual, openingPeriod) ? <Popconfirm key="delete" title="Retirer le solde de départ de cette période ?" okText="Supprimer" cancelText="Annuler" onConfirm={() => saveEntry({ reference_start: openingPeriod, acquired: 0, taken: 0, reason: entryForm.getFieldValue('reason') || 'Solde de départ supprimé' })}><Button danger loading={busy}>Supprimer</Button></Popconfirm> : null,
            <Button key="cancel" onClick={() => setEmployee(null)}>Annuler</Button>,
            <Button key="save" type="primary" loading={busy} onClick={() => entryForm.submit()}>Enregistrer</Button>,
        ]}>
            <Form form={entryForm} layout="vertical" onFinish={saveEntry}>
                {mode === 'report' ? <>
                    {[
                        ['opening_counter', 'Compteur au début de la période (h)', true],
                        ['manual_out', 'Heures sorties du compteur (h)', true],
                        ['monthly_gross', 'Salaire mensuel brut (€)', false],
                        ['monthly_hours', 'Volume horaire mensuel (h)', false],
                        ['hourly_gross', 'Taux horaire brut (€)', false],
                        ['advances', 'Avances (€)', true],
                        ['transport', 'Coût transport employeur (€)', true],
                    ].map(([name, label, required]) => <Form.Item key={String(name)} name={String(name)} label={String(label)} rules={[{ required: Boolean(required) }]}><InputNumber style={{ width: '100%' }} decimalSeparator="," /></Form.Item>)}
                    <Form.Item name="payroll_code" label="Matricule de paie"><Input /></Form.Item>
                    <Form.Item name="job_title" label="Intitulé du poste"><Input /></Form.Item>
                    <Form.Item name="archive_note" label="Note d’archivage"><Input /></Form.Item>
                    <Form.Item name="advance_description" label="Description des avances"><Input /></Form.Item>
                </> : mode === 'opening' ? <>
                    <LeaveAlert type="info" showIcon message="Un seul solde de départ par salarié, sur la période d’acquisition en cours au démarrage ou sur la précédente."
                        description={`Recopiez les jours acquis et déjà pris sur le dernier bulletin avant le ${moment(policy?.start_date).format('DD/MM/YYYY')}. Les mois suivants sont calculés automatiquement. L’enregistrer sur une autre période l’y déplace, il ne s’en ajoute pas un second.`} />
                    <Form.Item name="reference_start" label="Période d’acquisition concernée" rules={[{ required: true }]}><Select options={openingPeriods} onChange={(value: string) => {
                        setOpeningPeriod(value);
                        const already = recordedOpening(balances[employee as number]?.manual, value);
                        entryForm.setFieldsValue({ acquired: already?.acquired ?? 0, taken: already?.taken ?? 0, reason: already?.reason ?? '' });
                    }} /></Form.Item>
                    {/* The comma separator takes 9,75 and 9.75 alike; without it the comma was dropped (975). */}
                    <Form.Item name="acquired" label="Acquis" rules={[{ required: true }]}><InputNumber min={0} decimalSeparator="," /></Form.Item>
                    <Form.Item name="taken" label="Déjà pris" rules={[{ required: true }]}><InputNumber min={0} decimalSeparator="," /></Form.Item>
                </> : <>
                    <Form.Item name="source" label="Référence stable du congé (réutiliser pour corriger ou annuler)" rules={[{ required: true }]}><Input /></Form.Item>
                    <Form.Item name="kind" label="Type" rules={[{ required: true }]}><Select options={[{ value: 'consumption', label: 'Pris' }, { value: 'reservation', label: 'Réservé' }]} /></Form.Item>
                    <Form.Item name="date" label="Date d’effet" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item>
                    <Form.Item name="days" label="Nombre de jours — 0 pour annuler" rules={[{ required: true }]}><InputNumber min={0} decimalSeparator="," /></Form.Item>
                </>}
                <Form.Item name="reason" label="Motif" rules={[{ required: true }]}><Input.TextArea /></Form.Item>
            </Form>
        </Modal>
        <Modal title="Historique des droits" visible={history !== null} onCancel={() => setHistory(null)} footer={null} width={850}>
            <Table rowKey="id" dataSource={[...(history || [])].sort((a: any, b: any) => String(b.effective_date).localeCompare(String(a.effective_date)) || b.id - a.id)} columns={[
                { title: 'Date', dataIndex: 'effective_date', render: (value: string) => moment(value).format('DD/MM/YYYY') },
                { title: 'Opération', render: (_: any, row: any) => <Tooltip title={row.source_key}><span>{describeMovement(row)}</span></Tooltip> },
                { title: 'Jours', dataIndex: 'quantity', render: (value: any) => payrollNumber(value) },
                { title: 'Motif', dataIndex: 'reason' },
            ]} />
        </Modal>
    </Wrapper>;
}
