import { getAccounts } from '@/pages/app/super-admin/accounting/account-options/api';
import { handleError } from '@/utils';
import { useQuery } from '@tanstack/react-query';
import { Button, DatePicker, Form, Modal, Select, Table, Tabs } from 'antd';
import { SelectValue } from 'antd/es/select';
import axios from 'axios';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components';

interface Props {
  className?: string;
  visible: boolean;
  setShowModalInvoiceCheck: React.Dispatch<React.SetStateAction<boolean>>;
}

const { Option } = Select;

const SOURCE_LABELS: Record<string, string> = {
  shifts: 'shifts',
  clockings: 'pointages',
  contracts: 'contrats',
};

const TABS: { key: string; label: string; dataKey: string }[] = [
  { key: 'shifts', label: 'Shifts', dataKey: 'users' },
  { key: 'clockings', label: 'Clockings', dataKey: 'clockings' },
  { key: 'contracts', label: 'Contracts', dataKey: 'contracts' },
  { key: 'dimona', label: 'Dimona', dataKey: 'dimona' },
];

const eur = (centimes: number) =>
  `${(centimes / 100).toLocaleString('fr-BE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

interface SimulationLine {
  description: string;
  amount: number;
}

interface Simulation {
  unavailable?: boolean;
  reason?: string;
  system?: string;
  system_detail?: string;
  lines: SimulationLine[];
  sub_total: number;
  vat_rate: number;
  vat: number;
  total: number;
  counted_period?: { start: string; end: string } | null;
}

interface ComparisonLine {
  description: string;
  billed: number | null;
  computed: number | null;
  delta: number | null;
}

interface Comparison {
  invoice_id: string;
  date: string | null;
  status: string;
  billed_users: number | null;
  computed_users: number | null;
  users_delta: number | null;
  billed_sub_total: number;
  computed_sub_total: number | null;
  amount_delta: number | null;
  matches: boolean;
  lines: ComparisonLine[];
}

interface MultiDepartmentPerson {
  main_id: number;
  name: string;
  count: number;
  records: { record_id: number; department: string | null }[];
}

interface MultiDepartment {
  applicable: boolean;
  department_count: number;
  people_count: number;
  duplicated_users: number;
  people: MultiDepartmentPerson[];
}

const MultiDepartmentUsers: React.FC<{ data: MultiDepartment; totalUsers: number }> = ({ data, totalUsers }) => {
  if (!data.applicable || data.people_count === 0) return null;

  return (
    <div style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '12px 16px', marginBottom: 15 }}>
      <strong style={{ fontSize: 15 }}>Personnes présentes dans plusieurs départements</strong>
      <div style={{ marginTop: 4 }}>
        <strong>{data.people_count}</strong> personne{data.people_count > 1 ? 's' : ''} compté
        {data.people_count > 1 ? 'es' : 'e'} plusieurs fois, soit <strong>{data.duplicated_users}</strong> utilisateur
        {data.duplicated_users > 1 ? 's' : ''} sur les {totalUsers} facturés.
      </div>
      <div style={{ color: '#8c8c8c', fontSize: 12, marginTop: 4 }}>
        Un utilisateur est facturé par rattachement à un département, chaque rattachement étant un dossier employé
        distinct, avec ses contrats et ses données RH propres. Le compte en possède {data.department_count}.
      </div>
      <details style={{ marginTop: 8 }}>
        <summary style={{ cursor: 'pointer', color: '#8c8c8c', fontSize: 12 }}>
          Voir les {data.people_count} personnes
        </summary>
        <table style={{ width: '100%', marginTop: 6, fontSize: 13 }}>
          <tbody>
            {data.people.map((person) => (
              <tr key={`multi_${person.main_id}`} style={{ borderTop: '1px solid #f0f0f0' }}>
                <td style={{ padding: '4px 8px 4px 0', whiteSpace: 'nowrap' }}>{person.name}</td>
                <td style={{ padding: '4px 8px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                  &times;{person.count}
                </td>
                <td style={{ padding: '4px 0', color: '#8c8c8c' }}>
                  {person.records.map((record) => record.department ?? `fiche ${record.record_id}`).join(' · ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
};

const InvoiceComparison: React.FC<{ comparison: Comparison }> = ({ comparison }) => {
  const ok = comparison.matches;
  const tone = ok ? { border: '#b7eb8f', bg: '#f6ffed', ink: '#237804' } : { border: '#ffd591', bg: '#fff7e6', ink: '#d46b08' };
  const signed = (v: number | null, fmt: (n: number) => string) =>
    v === null ? '?' : v === 0 ? '0' : `${v > 0 ? '+' : ''}${fmt(v)}`;

  return (
    <div style={{ border: `1px solid ${tone.border}`, background: tone.bg, borderRadius: 6, padding: '12px 16px', marginBottom: 15 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}>
        <strong style={{ fontSize: 15 }}>
          Comparaison avec la facture {comparison.invoice_id}
          {comparison.date && <span style={{ fontWeight: 400, color: '#8c8c8c' }}> du {moment(comparison.date).format('DD/MM/YYYY')}</span>}
        </strong>
        <span style={{ color: tone.ink, fontWeight: 600 }}>{ok ? 'Concordant' : 'Écart détecté'}</span>
      </div>

      <table style={{ width: '100%', marginTop: 10, fontVariantNumeric: 'tabular-nums' }}>
        <thead>
          <tr style={{ color: '#8c8c8c', fontSize: 12, textAlign: 'right' }}>
            <th style={{ textAlign: 'left' }} />
            <th>Facturé</th>
            <th>Recalculé</th>
            <th>Écart</th>
          </tr>
        </thead>
        <tbody>
          <tr style={{ textAlign: 'right' }}>
            <td style={{ textAlign: 'left' }}>Utilisateurs</td>
            <td>{comparison.billed_users ?? '?'}</td>
            <td>{comparison.computed_users ?? '?'}</td>
            <td style={{ color: comparison.users_delta ? tone.ink : undefined, fontWeight: comparison.users_delta ? 600 : 400 }}>
              {signed(comparison.users_delta, (n) => `${n}`)}
            </td>
          </tr>
          <tr style={{ textAlign: 'right' }}>
            <td style={{ textAlign: 'left' }}>Montant HT</td>
            <td>{eur(comparison.billed_sub_total)}</td>
            <td>{comparison.computed_sub_total === null ? '?' : eur(comparison.computed_sub_total)}</td>
            <td style={{ color: comparison.amount_delta ? tone.ink : undefined, fontWeight: comparison.amount_delta ? 600 : 400 }}>
              {signed(comparison.amount_delta, eur)}
            </td>
          </tr>
        </tbody>
      </table>

      <details style={{ marginTop: 8 }}>
        <summary style={{ cursor: 'pointer', color: '#8c8c8c', fontSize: 12 }}>Détail ligne à ligne</summary>
        <table style={{ width: '100%', marginTop: 6, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
          <tbody>
            {comparison.lines.map((line, index) => (
              <tr key={`cmp_${index}`} style={{ textAlign: 'right', borderTop: '1px solid #f0f0f0' }}>
                <td style={{ textAlign: 'left' }}>{line.description}</td>
                <td>{line.billed === null ? '—' : eur(line.billed)}</td>
                <td>{line.computed === null ? '—' : eur(line.computed)}</td>
                <td style={{ color: line.delta ? tone.ink : undefined, fontWeight: line.delta ? 600 : 400 }}>
                  {line.delta === null ? '—' : line.delta === 0 ? '0' : signed(line.delta, eur)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      {!ok && (
        <div style={{ color: '#8c8c8c', fontSize: 12, marginTop: 8 }}>
          Un écart n&apos;est pas forcément une erreur de facturation : le recalcul s&apos;appuie sur les données
          d&apos;aujourd&apos;hui, alors que la facture a figé les siennes. Plus elle est ancienne, plus l&apos;écart vient
          probablement de là.
        </div>
      )}
    </div>
  );
};

const InvoiceSimulation: React.FC<{ simulation: Simulation }> = ({ simulation }) => {
  if (simulation.unavailable) {
    return (
      <div style={{ border: '1px solid #ffd591', background: '#fff7e6', borderRadius: 6, padding: 12, marginBottom: 15 }}>
        <strong>Simulation de la facture</strong>
        <div style={{ color: '#d46b08', marginTop: 4 }}>{simulation.reason}</div>
      </div>
    );
  }

  const row = (label: React.ReactNode, value: React.ReactNode, strong = false) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 20,
        padding: '5px 0',
        borderTop: '1px solid #f0f0f0',
        fontWeight: strong ? 600 : 400,
      }}
    >
      <span>{label}</span>
      <span style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{value}</span>
    </div>
  );

  return (
    <div style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '12px 16px', marginBottom: 15 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16 }}>
        <strong style={{ fontSize: 15 }}>Simulation de la facture</strong>
        {simulation.system && <span style={{ color: '#8c8c8c' }}>{simulation.system}</span>}
      </div>
      {simulation.system_detail && (
        <div style={{ color: '#8c8c8c', fontSize: 12, marginBottom: 8 }}>{simulation.system_detail}</div>
      )}
      {simulation.lines.map((line, index) => (
        <React.Fragment key={`sim_${index}`}>{row(line.description, eur(line.amount))}</React.Fragment>
      ))}
      {row('Sous-total HT', eur(simulation.sub_total), true)}
      {row(`TVA ${simulation.vat_rate} %`, eur(simulation.vat))}
      {row('Total TTC', eur(simulation.total), true)}
      <div style={{ color: '#8c8c8c', fontSize: 12, marginTop: 8 }}>
        Calculée par le code de facturation réel sur la période demandée. Une facture émise peut différer, sa fenêtre
        courant de la date de facturation à l&apos;heure d&apos;exécution du job.
        {simulation.counted_period && (
          <> Fenêtre de comptage utilisée : {simulation.counted_period.start} → {simulation.counted_period.end}.</>
        )}
      </div>
    </div>
  );
};

interface InvoicePeriod {
  invoice_id: string;
  period: number | null;
  date: string | null;
  status: string;
  system: string;
  sub_total: number;
  total: number;
  billed_users: number | null;
  users_line: string | null;
  start: string | null;
  end: string | null;
}

const getInvoicePeriods = async (accountId: string): Promise<InvoicePeriod[]> => {
  const { data } = await axios.get<{ periods: InvoicePeriod[] }>(
    `${process.env.REACT_APP_API_URL}/v3/super-admin/${accountId}/invoice-periods`,
  );
  return data.periods ?? [];
};

const shortDateTime = (value: string | null) => (value ? moment(value).format('DD/MM/YYYY HH:mm') : '?');

const ModalInvoiceCheck: React.FC<Props> = ({ className, visible, setShowModalInvoiceCheck }) => {
  // La liste des comptes ne peut pas venir du tableau derrière : il est paginé et filtré,
  // ce qui faisait disparaître du dropdown tous les comptes hors de la page courante.
  const { data: accounts = [], isFetching: loadingAccounts } = useQuery({
    queryKey: ['super-admin-invoice-check-accounts'],
    queryFn: getAccounts,
    enabled: visible,
    staleTime: 5 * 60 * 1000,
  });

  const [form] = Form.useForm();
  const [accountId, setAccountId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [data, setData] = useState<any | null>(null);
  const [columns, setColumns] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<string>('shifts');
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [exporting, setExporting] = useState<'txt' | 'xlsx' | null>(null);
  // Fenêtre exacte d'une facture, heure du job comprise. Une date nue est bornée à la journée
  // côté API, ce qui ne peut pas retomber sur le montant facturé.
  const [exactPeriod, setExactPeriod] = useState<{ start: string; end: string } | null>(null);
  const [targetInvoice, setTargetInvoice] = useState<string | null>(null);

  const { data: periods = [], isFetching: loadingPeriods } = useQuery({
    queryKey: ['super-admin-invoice-periods', accountId],
    queryFn: () => getInvoicePeriods(accountId as string),
    enabled: visible && !!accountId,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    // form.resetFields();
    // setData(null);
    setLoading(false);
  }, [visible]);

  useEffect(() => {
    setColumns([
      {
        title: 'User',
        dataIndex: 'name',
        key: 'name',
      },
      {
        title: 'Début',
        dataIndex: 'startdate',
        key: 'startdate',
      },
      {
        title: 'Fin',
        dataIndex: 'enddate',
        key: 'enddate',
      },
      {
        title: 'Date de suppression',
        dataIndex: 'deleted_date',
        key: 'deleted_date',
      },
    ]);
  }, []);

  const runCheck = (startParam: string, endParam: string, invoiceId?: string) => {
    setLoading(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/invoiceCheck`, {
        params: { accountId, start: startParam, end: endParam, invoiceId },
      })
      .then(({ data }) => {
        setData(data);
        setLoading(false);
        setStart(startParam);
        setEnd(endParam);
      })
      .catch((err) => {
        setLoading(false);
        console.log(err);
      });
  };

  const onFinish = (values: any) => {
    // La fenêtre exacte prime tant que les dates affichées correspondent toujours à la facture
    // reprise. Dès que l'utilisateur touche à une date, on repasse sur des journées pleines.
    if (exactPeriod) {
      runCheck(exactPeriod.start, exactPeriod.end, targetInvoice ?? undefined);
      return;
    }
    runCheck(values.start.format('YYYY-MM-DD'), values.end.format('YYYY-MM-DD'));
  };

  const usePeriod = (period: InvoicePeriod) => {
    if (!period.start || !period.end) return;
    form.setFieldsValue({ start: moment(period.start), end: moment(period.end) });
    setExactPeriod({ start: period.start, end: period.end });
    setTargetInvoice(period.invoice_id);
    runCheck(period.start, period.end, period.invoice_id);
  };

  const onTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  const onExport = (format: 'txt' | 'xlsx' = 'txt') => {
    const isXlsx = format === 'xlsx';
    setExporting(format);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/${accountId}/export-verify-invoice${isXlsx ? '-xlsx' : ''}`,
        {
          start,
          end,
        },
        { responseType: 'blob' },
      )
      .then((response) => {
        const mime = isXlsx
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'text/plain';
        const url = window.URL.createObjectURL(new Blob([response.data], { type: mime }));
        const link = document.createElement('a');
        const disposition = response.headers['content-disposition'];
        let filename = `export-verify-invoice-${accountId}-${moment().unix()}.${format}`;
        if (disposition && disposition.indexOf('filename=') !== -1) {
          const match = disposition.match(/filename="?([^"]+)"?/);
          if (match && match[1]) {
            filename = match[1];
          }
        }
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);
      })
      .catch((error) => handleError(error))
      .finally(() => setExporting(null));
  };

  return (
    <Modal
      forceRender={true}
      maskClosable={false}
      destroyOnClose={true}
      visible={visible}
      onOk={() => form.submit()}
      onCancel={() => setShowModalInvoiceCheck(false)}
      title="Vérification factures"
      footer={null}
      width={'75%'}
      className={className}
    >
      <Form layout="vertical" form={form} onFinish={onFinish} size="large">
        <Form.Item name="accountId" label="Compte" rules={[{ required: true, message: '' }]}>
          <Select
            clearIcon
            getPopupContainer={(trigger) => trigger}
            showSearch
            loading={loadingAccounts}
            placeholder={loadingAccounts ? 'Chargement des comptes...' : 'Choisir un compte existant'}
            optionFilterProp="children"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            onChange={(value: SelectValue) => {
              setAccountId(`${value}`);
              setExactPeriod(null);
              setTargetInvoice(null);
            }}
          >
            {accounts.map((account) => (
              <Option key={`account_${account.id}`} value={`${account.id}`}>
                {`${account.company} (#${account.id})`}
              </Option>
            ))}
          </Select>
        </Form.Item>
        <div style={{ display: 'flex', gap: 25 }}>
          <Form.Item label="Début" name="start" rules={[{ required: true }]} style={{ flex: 1 }}>
            <DatePicker
              format={'L'}
              style={{ width: '100%' }}
              onSelect={(e) => {
                form.setFieldsValue({ start: e });
                setExactPeriod(null);
                setTargetInvoice(null);
              }}
            />
          </Form.Item>
          <Form.Item label="Fin" name="end" rules={[{ required: true }]} style={{ flex: 1 }}>
            <DatePicker
              format={'L'}
              style={{ width: '100%' }}
              onSelect={(e) => {
                form.setFieldsValue({ end: e });
                setExactPeriod(null);
                setTargetInvoice(null);
              }}
            />
          </Form.Item>
        </div>
        <Button block type="primary" htmlType="submit" loading={loading}>
          GO
        </Button>
      </Form>
      {accountId && (loadingPeriods || periods.length > 0) && (
        <div style={{ marginTop: 20, border: '1px solid #d9d9d9', borderRadius: 6, padding: '10px 14px' }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>
            Périodes de facturation réelles
            {loadingPeriods && <span style={{ color: '#8c8c8c', fontWeight: 400 }}> — chargement...</span>}
          </div>
          <div style={{ color: '#8c8c8c', fontSize: 12, marginBottom: 8 }}>
            Le job de facturation ne court pas de minuit à minuit mais de la date de facturation à son heure
            d&apos;exécution. Reprendre ces bornes rejoue la facture à l&apos;identique.
          </div>
          {periods.map((period) => (
            <div
              key={period.invoice_id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                padding: '7px 0',
                borderTop: '1px solid #f0f0f0',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontVariantNumeric: 'tabular-nums' }}>
                  <strong>{period.invoice_id}</strong>
                  <span style={{ color: '#8c8c8c' }}>
                    {' '}
                    · {period.date ? moment(period.date).format('DD/MM/YYYY') : '?'} · {period.status} ·{' '}
                    {eur(period.sub_total)} HT
                    {period.billed_users !== null && <> · {period.billed_users} users</>}
                  </span>
                </div>
                <div style={{ color: '#8c8c8c', fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
                  {shortDateTime(period.start)} → {shortDateTime(period.end)} · {period.system}
                </div>
              </div>
              <Button
                size="small"
                type={exactPeriod?.start === period.start && exactPeriod?.end === period.end ? 'primary' : 'default'}
                disabled={!period.start || !period.end}
                onClick={() => usePeriod(period)}
              >
                Utiliser ces dates
              </Button>
            </div>
          ))}
        </div>
      )}
      {!loading && accountId && data && (
        <div style={{ marginTop: 25 }}>
          <p>Compte: {accounts.find((account) => `${account.id}` === `${accountId}`)?.company}</p>
          <p style={{ fontSize: 16, marginBottom: 4 }}>
            <strong>Utilisateurs facturés : {data.total_users}</strong>
            {data.total_users_rule === 'union' ? (
              <span style={{ color: '#8c8c8c' }}> (union des sources)</span>
            ) : (
              data.total_users_source && (
                <span style={{ color: '#8c8c8c' }}>
                  {' '}
                  (compteur le plus élevé : {SOURCE_LABELS[data.total_users_source] ?? data.total_users_source})
                </span>
              )
            )}
            {data.billing_system && <span style={{ color: '#8c8c8c' }}> · {data.billing_system}</span>}
          </p>
          {typeof data.total_people === 'number' && (
            <p style={{ color: '#8c8c8c', marginBottom: 4 }}>
              Soit {data.total_people} personne{data.total_people > 1 ? 's' : ''} physique
              {data.total_people > 1 ? 's' : ''} : un utilisateur est facturé par rattachement à un département.
            </p>
          )}
          <p style={{ color: '#8c8c8c', marginBottom: 15 }}>
            {data.total_users_rule === 'union' ? (
              <>
                Ce compte est facturé sur l&apos;union de ses sources : shifts, pointages, dimona, contrats et sms
                confondus, chaque utilisateur ne comptant qu&apos;une fois.
                {typeof data.sms?.count === 'number' && data.sms.count > 0 && <> Dont {data.sms.count} en sms.</>}
              </>
            ) : (
              <>Le total est le compteur le plus élevé, pas la somme. La dimona n&apos;entre pas dans la facturation.</>
            )}
          </p>
          {data.comparison && <InvoiceComparison comparison={data.comparison} />}
          {data.multi_department && (
            <MultiDepartmentUsers data={data.multi_department} totalUsers={data.total_users} />
          )}
          {data.simulation && <InvoiceSimulation simulation={data.simulation} />}
          <div style={{ display: 'flex', gap: 10, marginBottom: 15 }}>
            <Button type="primary" onClick={() => onExport('xlsx')} loading={exporting === 'xlsx'}>
              Export .xlsx
            </Button>
            <Button onClick={() => onExport('txt')} loading={exporting === 'txt'}>
              Export .txt
            </Button>
          </div>
          <Tabs type="card" onChange={onTabChange} activeKey={activeTab == '' ? 'shifts' : activeTab}>
            {TABS.map(({ key, label, dataKey }) => {
              const section = data[dataKey];
              if (!section) return null;
              return (
                <Tabs.TabPane tab={label} key={key}>
                  <div>
                    <h3>
                      {label} ({section.count})
                      {typeof section.people === 'number' && (
                        <span style={{ fontWeight: 400, color: '#8c8c8c' }}> — {section.people} personnes</span>
                      )}
                      {section.billed === false && (
                        <span style={{ fontWeight: 400, color: '#d46b08' }}> — non facturé</span>
                      )}
                    </h3>
                    <Table dataSource={section.detail} columns={columns} />
                  </div>
                </Tabs.TabPane>
              );
            })}
          </Tabs>
        </div>
      )}
    </Modal>
  );
};

export default styled(ModalInvoiceCheck)`
  .ant-modal-content {
    top: -50px !important;
  }
`;
