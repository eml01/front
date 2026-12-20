import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import { handleError } from '@/utils';
import { Button, Card, Col, Input, Row, Select, Spin, Table, Tabs, Tag, message } from 'antd';
import { ColumnsType } from 'antd/es/table';
import moment from 'moment';
import React, { FC, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { getHubSpotHealth, linkHubSpotAccount } from './api';
import {
  HubSpotAccountLinksPayload,
  HubSpotAccountLinksResponse,
  HubSpotAmbiguity,
  HubSpotBrick,
  HubSpotFailure,
  HubSpotFailureAccount,
  HubSpotHealthResponse,
  HubSpotQualityCheck,
  HubSpotQualityExample,
  HubSpotUnlinkedAccount,
  HubSpotUnlinkedStatus,
} from './types';

// The record pages of the portal: 0-1 contacts, 0-2 companies, 0-3 deals.
const HUBSPOT_RECORD_URL: Record<'company' | 'contact' | 'deal', string> = {
  contact: 'https://app.hubspot.com/contacts/7504535/record/0-1/',
  company: 'https://app.hubspot.com/contacts/7504535/record/0-2/',
  deal: 'https://app.hubspot.com/contacts/7504535/record/0-3/',
};

const BRICK_LABELS: Record<string, string> = {
  contact: 'Contacts',
  company: 'Fiches companies',
  sector: "Secteurs d'activité",
  company_link: 'Appariement des comptes',
};

const STATUS_LABELS: Record<HubSpotUnlinkedStatus, { label: string; color: string }> = {
  unlinked: { label: 'Sans company', color: 'orange' },
  dead: { label: 'Company supprimée', color: 'red' },
  excluded: { label: 'Exclu (999999999)', color: 'default' },
  linked: { label: 'Company OK', color: 'green' },
};

// The same rules as the backend, so a row leaves the list the moment the
// three ids it needs are there.
const isCompanyFilled = (id: string | null | undefined) => !!id && !['', '0', '999999999'].includes(id);
const isContactFilled = (id: string | null | undefined) => !!id && /^[1-9][0-9]*$/.test(id);
const isDealFilled = (id: string | null | undefined) => !!id && /^[0-9]{8,}$/.test(id);

const AMBIGUITY_LABELS: Record<HubSpotAmbiguity['on'], string> = {
  vat: 'Plusieurs fiches portent sa TVA',
  name: 'Plusieurs fiches portent son nom',
  similar: 'Une fiche porte un nom proche',
};

const QUALITY_LABELS: Record<string, { title: string; hint: string }> = {
  missing_vat: {
    title: 'Comptes facturés sans TVA',
    hint: "La TVA est la clé d'appariement avec HubSpot. Sans elle, une fiche ne peut être reliée que par le nom.",
  },
  missing_sector: {
    title: "Comptes facturés sans secteur d'activité",
    hint: 'Le secteur part vers HubSpot et sert à segmenter.',
  },
  country_not_iso: {
    title: "Comptes facturés dont le pays n'est pas un code ISO",
    hint: 'Un pays comme OTHERS part dans "others" côté HubSpot.',
  },
  sales_without_owner: {
    title: 'Sales sans owner HubSpot',
    hint: "Leurs comptes partent sans owner. L'id d'owner HubSpot se renseigne dans la table sales.",
  },
  customer_success_without_owner: {
    title: 'Customer success sans owner HubSpot',
    hint: 'Leurs comptes partent sans customer success.',
  },
  shared_companies: {
    title: 'Fiches partagées par plusieurs comptes facturés',
    hint: 'Pas une erreur : la fiche cumule les utilisateurs et le MRR des comptes, et prend le type du plus fort.',
  },
};

const SEVERITY_COLORS: Record<HubSpotQualityCheck['severity'], string> = {
  error: '#fc5c7d',
  warning: '#faad14',
  info: '#1890ff',
};

// Paying first, so the list opens on what matters to the sales.
const TYPE_ORDER = [
  'PAID',
  'PAID-CLOCKING',
  'SEASONAL',
  'ONBOARDING',
  'ONBOARDING FINISHED',
  'TRIAL',
  'TRIAL_CONFIRMED',
  'FREE',
  'FREE-CLOCKING',
  'CHURN',
  'INACTIVE',
  'BANKRUPT',
  'DEMO',
  'LEAD_EXPIRED',
  'TRIAL_CANCELLED',
];

const typeRank = (type: string | null) => {
  const index = TYPE_ORDER.indexOf(type || '');
  return index === -1 ? TYPE_ORDER.length : index;
};

const formatDate = (value: string | null | undefined, withTime = true) =>
  value ? moment(value).format(withTime ? 'DD/MM/YYYY HH:mm' : 'DD/MM/YYYY') : '-';

const hubspotLink = (type: 'company' | 'contact' | 'deal', id: string | null | undefined, label?: string) =>
  id ? (
    <a href={`${HUBSPOT_RECORD_URL[type]}${id}`} target="_blank" rel="noreferrer">
      {label || id}
    </a>
  ) : (
    '-'
  );

// Every company name on the page opens the super-admin account page, which
// needs the account and one of its departments.
const accountLink = (accountId: number, departmentId: number | null | undefined, label: string | null) =>
  departmentId ? (
    <Link to={`/app/super-admin/accounts/${accountId}/${departmentId}`} target="_blank" rel="noreferrer">
      {label || accountId}
    </Link>
  ) : (
    <span>{label || accountId}</span>
  );

interface Props {
  className?: string;
}

const AppSuperAdminHubSpotSync: FC<Props> = ({ className }) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [health, setHealth] = useState<HubSpotHealthResponse | null>(null);

  const load = () => {
    setLoading(true);
    getHubSpotHealth()
      .then(setHealth)
      .catch((err) => handleError(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <ContainerView className={className}>
      <TableView>
        <div className="header">
          <div>
            <h2>Synchro HubSpot</h2>
            {health && <span className="generated">État au {formatDate(health.generatedAt)}</span>}
          </div>
          <Button onClick={load} loading={loading}>
            Actualiser
          </Button>
        </div>
        {loading && !health ? (
          <div className="spinner">
            <Spin spinning />
          </div>
        ) : (
          health && (
            <div className="content">
              <Bricks bricks={health.bricks} />
              <Tabs defaultActiveKey="unlinked" className="tabs">
                <Tabs.TabPane tab={`Comptes incomplets (${health.unlinked.length})`} key="unlinked">
                  <UnlinkedTable accounts={health.unlinked} />
                </Tabs.TabPane>
                <Tabs.TabPane tab={`Ambiguïtés de l'appariement (${health.ambiguities.length})`} key="ambiguities">
                  <AmbiguitiesTable ambiguities={health.ambiguities} />
                </Tabs.TabPane>
                <Tabs.TabPane tab={`Échecs sur 7 jours (${health.failures.length})`} key="failures">
                  <FailuresTable failures={health.failures} />
                </Tabs.TabPane>
                <Tabs.TabPane
                  tab={`Valeurs sans correspondance (${Object.values(health.unmapped).reduce(
                    (sum, values) => sum + Object.keys(values).length,
                    0,
                  )})`}
                  key="unmapped"
                >
                  <UnmappedList unmapped={health.unmapped} />
                </Tabs.TabPane>
                <Tabs.TabPane
                  tab={`Données Shyfter à compléter (${health.quality
                    .filter((check) => check.severity !== 'info')
                    .reduce((sum, check) => sum + check.count, 0)})`}
                  key="quality"
                >
                  <QualityCards checks={health.quality} />
                </Tabs.TabPane>
              </Tabs>
            </div>
          )
        )}
      </TableView>
    </ContainerView>
  );
};

const Bricks: FC<{ bricks: HubSpotBrick[] }> = ({ bricks }) => (
  <Row gutter={[16, 16]} className="bricks">
    {bricks.map((brick) => (
      <Col xs={24} md={12} xl={6} key={brick.type}>
        <Card
          size="small"
          title={BRICK_LABELS[brick.type] || brick.label}
          extra={<Tag color={brick.alert ? 'red' : 'green'}>{brick.alert ? 'Alerte' : 'OK'}</Tag>}
        >
          <p className="summary">{brick.summary}</p>
          {brick.problems.map((problem) => (
            <p className="problem" key={problem}>
              {problem}
            </p>
          ))}
          <p className="last-run">
            Dernier run : {formatDate(brick.last_run_at)} · {brick.runs} run{brick.runs > 1 ? 's' : ''} sur 24 h
            (attendu : {brick.expected_runs})
          </p>
        </Card>
      </Col>
    ))}
  </Row>
);

const UnlinkedTable: FC<{ accounts: HubSpotUnlinkedAccount[] }> = ({ accounts }) => {
  const [list, setList] = useState<HubSpotUnlinkedAccount[]>(accounts);
  const [status, setStatus] = useState<HubSpotUnlinkedStatus | 'all'>('all');
  const [type, setType] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  useEffect(() => {
    setList(accounts);
  }, [accounts]);

  const types = useMemo(
    () =>
      Array.from(new Set(list.map((account) => account.account_type || '?'))).sort((a, b) => typeRank(a) - typeRank(b)),
    [list],
  );

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return list
      .filter((account) => status === 'all' || account.status === status)
      .filter((account) => type === 'all' || (account.account_type || '?') === type)
      .filter(
        (account) =>
          needle === '' ||
          String(account.account_id).includes(needle) ||
          (account.company || '').toLowerCase().includes(needle) ||
          (account.vat || '').toLowerCase().includes(needle),
      )
      .sort((a, b) => typeRank(a.account_type) - typeRank(b.account_type) || b.account_id - a.account_id);
  }, [list, status, type, search]);

  // What the backend kept, applied to the row; a row with its three ids leaves.
  const onSaved = (updated: HubSpotAccountLinksResponse['account']) => {
    setList((current) =>
      current.flatMap((row) => {
        if (row.account_id !== updated.account_id) {
          return [row];
        }
        const companyFilled = isCompanyFilled(updated.hubspot_uuid);
        const next: HubSpotUnlinkedAccount = {
          ...row,
          company_id: updated.hubspot_uuid ?? row.company_id,
          hubspot_contact_id: updated.hubspot_contact_id,
          hubspot_deal_id: updated.hubspot_deal_id,
          status: companyFilled ? 'linked' : row.status,
          dead_at: companyFilled ? null : row.dead_at,
          missing_company: !companyFilled,
          missing_contact: !isContactFilled(updated.hubspot_contact_id),
          missing_deal: !isDealFilled(updated.hubspot_deal_id),
        };
        if (!next.missing_company && !next.missing_contact && !next.missing_deal) {
          message.info(`${row.company || row.account_id} : les trois ids sont là, le compte quitte la liste`);
          return [];
        }
        return [next];
      }),
    );
  };

  const columns: ColumnsType<HubSpotUnlinkedAccount> = [
    { title: 'ID', dataIndex: 'account_id', key: 'account_id', width: 70 },
    {
      title: 'Société',
      dataIndex: 'company',
      key: 'company',
      render(_, record) {
        return accountLink(record.account_id, record.department_id, record.company);
      },
    },
    {
      title: 'Type',
      dataIndex: 'account_type',
      key: 'account_type',
      width: 110,
      render(value) {
        return <Tag>{value || '?'}</Tag>;
      },
    },
    {
      title: 'TVA',
      dataIndex: 'vat',
      key: 'vat',
      render(value) {
        return value || <span className="missing">manquante</span>;
      },
    },
    {
      title: 'Créé le',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 100,
      render: (value) => formatDate(value, false),
    },
    { title: 'Sales', dataIndex: 'sales_name', key: 'sales_name', render: (value) => value || '-' },
    {
      title: 'Statut',
      dataIndex: 'status',
      key: 'status',
      render(value: HubSpotUnlinkedStatus) {
        return <Tag color={STATUS_LABELS[value].color}>{STATUS_LABELS[value].label}</Tag>;
      },
    },
    {
      title: 'Company',
      key: 'company_id',
      width: 190,
      render(_, record) {
        return (
          <IdCell
            account={record}
            field="company_id"
            type="company"
            value={record.status === 'linked' || record.status === 'dead' ? record.company_id : null}
            missing={record.missing_company}
            onSaved={onSaved}
          />
        );
      },
    },
    {
      title: 'Contact',
      key: 'hubspot_contact_id',
      width: 190,
      render(_, record) {
        return (
          <IdCell
            account={record}
            field="contact_id"
            type="contact"
            value={record.hubspot_contact_id}
            missing={record.missing_contact}
            onSaved={onSaved}
          />
        );
      },
    },
    {
      title: 'Deal',
      key: 'hubspot_deal_id',
      width: 190,
      render(_, record) {
        return (
          <IdCell
            account={record}
            field="deal_id"
            type="deal"
            value={record.hubspot_deal_id}
            missing={record.missing_deal}
            onSaved={onSaved}
          />
        );
      },
    },
  ];

  return (
    <div>
      <p className="hint">
        Un compte reste ici tant qu’il lui manque un des trois ids HubSpot. Colle l’id dans le champ : il est vérifié
        dans le portail et enregistré dès que tu quittes le champ, et la ligne disparaît quand les trois sont là.
      </p>
      <div className="filters">
        <Select value={status} onChange={setStatus} style={{ width: 220 }}>
          <Select.Option value="all">Tous les statuts company</Select.Option>
          {(Object.keys(STATUS_LABELS) as HubSpotUnlinkedStatus[]).map((key) => (
            <Select.Option value={key} key={key}>
              {STATUS_LABELS[key].label}
            </Select.Option>
          ))}
        </Select>
        <Select value={type} onChange={setType} style={{ width: 200 }}>
          <Select.Option value="all">Tous les types</Select.Option>
          {types.map((value) => (
            <Select.Option value={value} key={value}>
              {value}
            </Select.Option>
          ))}
        </Select>
        <Input
          placeholder="ID, société ou TVA"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 250 }}
          allowClear
        />
        <span className="count">{rows.length} compte(s)</span>
      </div>
      <Table columns={columns} dataSource={rows} rowKey="account_id" size="small" pagination={{ pageSize: 50 }} />
    </div>
  );
};

// One HubSpot id typed in place and saved when the field is left. The backend
// checks it against the portal before writing it, so a typo comes back as a
// refusal and the field goes back to what it held.
const IdCell: FC<{
  account: HubSpotUnlinkedAccount;
  field: keyof HubSpotAccountLinksPayload;
  type: 'company' | 'contact' | 'deal';
  value: string | null;
  missing: boolean;
  onSaved: (account: HubSpotAccountLinksResponse['account']) => void;
}> = ({ account, field, type, value, missing, onSaved }) => {
  const [draft, setDraft] = useState<string>(value || '');
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    setDraft(value || '');
  }, [value]);

  const save = async () => {
    const next = draft.trim();
    if (next === '' || next === (value || '')) {
      setDraft(value || '');
      return;
    }
    if (!/^[1-9][0-9]*$/.test(next)) {
      message.error('Un id HubSpot est un nombre');
      setDraft(value || '');
      return;
    }
    setSaving(true);
    try {
      const { results, account: updated } = await linkHubSpotAccount(account.account_id, { [field]: next });
      const result = results[type];
      if (result?.ok) {
        message.success(result.message);
        onSaved(updated);
      } else {
        message.error(result?.message || 'Refusé par HubSpot');
        setDraft(value || '');
      }
    } catch (err) {
      handleError(err);
      setDraft(value || '');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="id-cell">
      <Input
        size="small"
        className={missing ? 'is-missing' : ''}
        value={draft}
        placeholder="id HubSpot"
        disabled={saving}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onPressEnter={(e) => (e.target as HTMLInputElement).blur()}
      />
      {value && !missing && (
        <a href={`${HUBSPOT_RECORD_URL[type]}${value}`} target="_blank" rel="noreferrer" title="Ouvrir dans HubSpot">
          ↗
        </a>
      )}
    </div>
  );
};

const AmbiguitiesTable: FC<{ ambiguities: HubSpotAmbiguity[] }> = ({ ambiguities }) => {
  const columns: ColumnsType<HubSpotAmbiguity> = [
    { title: 'ID', dataIndex: 'account_id', key: 'account_id', width: 80 },
    {
      title: 'Société',
      dataIndex: 'company',
      key: 'company',
      render(_, record) {
        return accountLink(record.account_id, record.department_id, record.company);
      },
    },
    {
      title: 'Type',
      dataIndex: 'account_type',
      key: 'account_type',
      render(value) {
        return <Tag>{value || '?'}</Tag>;
      },
    },
    {
      title: 'Motif',
      dataIndex: 'on',
      key: 'on',
      render: (value: HubSpotAmbiguity['on']) => AMBIGUITY_LABELS[value] || value,
    },
    {
      title: 'Fiches HubSpot candidates',
      key: 'candidates',
      render(_, record) {
        return (
          <ul className="candidates">
            {record.candidates.map((id, index) => (
              <li key={id}>
                {hubspotLink('company', id, record.names?.[index] ? `${record.names[index]} (${id})` : id)}
              </li>
            ))}
          </ul>
        );
      },
    },
  ];

  return (
    <div>
      <p className="hint">
        L’appariement de la nuit n’a pas tranché ces comptes : une personne choisit la bonne fiche dans HubSpot (fusion
        des doublons ou lien à la main), et la nuit suivante les reprend.
      </p>
      <Table columns={columns} dataSource={ambiguities} rowKey="account_id" size="small" pagination={false} />
    </div>
  );
};

const FailuresTable: FC<{ failures: HubSpotFailure[] }> = ({ failures }) => {
  const columns: ColumnsType<HubSpotFailure> = [
    { title: 'Date', dataIndex: 'created_at', key: 'created_at', render: (value) => formatDate(value), width: 140 },
    {
      title: 'Brique',
      dataIndex: 'object_type',
      key: 'object_type',
      width: 120,
      render(value) {
        return <Tag>{value}</Tag>;
      },
    },
    { title: 'Run', dataIndex: 'run_id', key: 'run_id', width: 70 },
    {
      title: 'Objet',
      key: 'object',
      render(_, record) {
        return record.object_type === 'company' ? hubspotLink('company', record.object_id) : record.object_id;
      },
    },
    {
      title: 'Comptes',
      dataIndex: 'accounts',
      key: 'accounts',
      render(value: HubSpotFailureAccount[]) {
        return value.length === 0
          ? '-'
          : value.map((account, index) => (
              <span key={account.account_id}>
                {index > 0 && ', '}
                {accountLink(account.account_id, account.department_id, account.company)}
              </span>
            ));
      },
    },
    { title: 'HTTP', dataIndex: 'status', key: 'status', width: 70, render: (value) => value || '-' },
    {
      title: 'Message',
      dataIndex: 'message',
      key: 'message',
      render(value) {
        return <span className="message">{value || '-'}</span>;
      },
    },
  ];

  return <Table columns={columns} dataSource={failures} rowKey="id" size="small" pagination={{ pageSize: 50 }} />;
};

const UnmappedList: FC<{ unmapped: Record<string, Record<string, number>> }> = ({ unmapped }) => {
  const properties = Object.keys(unmapped);

  if (properties.length === 0) {
    return <p className="hint">Toutes les valeurs de Shyfter ont une correspondance dans HubSpot.</p>;
  }

  return (
    <div>
      <p className="hint">
        Valeurs présentes dans Shyfter que HubSpot ne connaît pas : elles ne partent pas. Soit on ajoute l’option côté
        HubSpot, soit on ajoute la correspondance dans la table hubspot_value_maps.
      </p>
      {properties.map((property) => (
        <Card size="small" title={property} key={property} className="unmapped-card">
          {Object.entries(unmapped[property]).map(([value, count]) => (
            <Tag key={value}>
              {value} ({count})
            </Tag>
          ))}
        </Card>
      ))}
    </div>
  );
};

// The department id is only there to build the account link; it is not a column.
const HIDDEN_EXAMPLE_KEYS = ['department_id'];

const QualityCards: FC<{ checks: HubSpotQualityCheck[] }> = ({ checks }) => (
  <Row gutter={[16, 16]}>
    {checks.map((check) => {
      const label = QUALITY_LABELS[check.key] || { title: check.key, hint: '' };
      const keys =
        check.examples.length > 0
          ? Object.keys(check.examples[0]).filter((key) => !HIDDEN_EXAMPLE_KEYS.includes(key))
          : [];
      const columns: ColumnsType<HubSpotQualityExample> = keys.map((key) => ({
        title: key,
        dataIndex: key,
        key,
        render(value, record) {
          if (key === 'company' && typeof record.account_id === 'number') {
            return accountLink(record.account_id, record.department_id as number | null, value as string | null);
          }
          return value === null || value === '' ? <span className="missing">vide</span> : String(value);
        },
      }));

      return (
        <Col xs={24} xl={12} key={check.key}>
          <Card
            size="small"
            title={label.title}
            extra={<Tag color={check.count === 0 ? 'green' : SEVERITY_COLORS[check.severity]}>{check.count}</Tag>}
          >
            <p className="hint">{label.hint}</p>
            {check.examples.length > 0 && (
              <Table
                columns={columns}
                dataSource={check.examples}
                rowKey={(_, index) => String(index)}
                size="small"
                pagination={{ pageSize: 10, hideOnSinglePage: true }}
              />
            )}
            {check.count > check.examples.length && (
              <p className="hint">
                {check.examples.length} premiers affichés sur {check.count}.
              </p>
            )}
          </Card>
        </Col>
      );
    })}
  </Row>
);

export default styled(AppSuperAdminHubSpotSync)`
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 10px 10px;

    h2 {
      margin: 0;
    }

    .generated {
      color: #888;
      font-size: 12px;
    }
  }

  .spinner {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 25px;
  }

  .content {
    padding: 0 10px 20px;
  }

  .bricks {
    margin-bottom: 20px;

    .summary {
      margin-bottom: 4px;
    }

    .problem {
      color: #fc5c7d;
      margin-bottom: 4px;
    }

    .last-run {
      color: #888;
      font-size: 12px;
      margin: 0;
    }
  }

  .filters {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;

    .count {
      color: #888;
    }
  }

  .hint {
    color: #888;
  }

  .missing {
    color: #fc5c7d;
  }

  .message {
    font-family: monospace;
    font-size: 12px;
  }

  .candidates {
    margin: 0;
    padding-left: 16px;
  }

  .id-cell {
    display: flex;
    align-items: center;
    gap: 6px;

    .is-missing {
      border-color: #fc5c7d;
    }
  }

  .unmapped-card {
    margin-bottom: 12px;
  }
`;
