import ContainerView from '@/layouts/ContainerView';
import { handleError } from '@/utils';
import { Button, Input, message, Popconfirm, Select, Table } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import Axios from 'axios';
import React, { useCallback, useEffect, useState } from 'react';
import styled from 'styled-components';
import ModalSwitchToNewPricing from './ModalSwitchToNewPricing';

interface AccountRow {
  accountId: string;
  accountName: string;
  departmentId: string;
  departmentName: string;
  accountType: string;
  newPrices?: boolean;
  onNewPricing: boolean;
  pendingUntil?: string | null;
  migrationEmailTemplate?: 'large' | 'mid' | 'small' | null;
  migrationSkippedAt?: string | null;
  migrationEmail30dSentAt?: string | null;
  migrationEmail3dSentAt?: string | null;
  migrationEmail1dSentAt?: string | null;
  hasPackInPricingAccounts?: boolean;
  totalInvoicedCentimes: number;
  totalInvoicedFormatted: string;
  customerId: string | null;
  email?: string | null;
  subscriptionBillingPeriod: 'yearly' | 'monthly' | null;
  nextBillingDate?: string | null;
  oldMrrCentimes: number;
  oldMrrFormatted: string;
  forecastMrrCentimes: number | null;
  forecastMrrFormatted: string | null;
  newMrrCentimes: number | null;
  newMrrFormatted: string | null;
  effectiveNewMrrCentimes: number;
  effectiveNewMrrFormatted: string;
  [key: string]: unknown;
}

function formatEur(centimes: number): string {
  return new Intl.NumberFormat('fr-BE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(centimes / 100);
}

function shortDate(date?: string | null): string {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return String(date);
  return d.toLocaleDateString('fr-BE', { day: '2-digit', month: '2-digit' });
}

type StatusStyle = { label: string; bg: string; color: string; border: string };

function getMigrationStatus(row: AccountRow): StatusStyle {
  if (row.migrationSkippedAt) {
    return { label: 'Skipped', bg: '#434343', color: '#ffffff', border: '#434343' };
  }
  if (row.onNewPricing && !row.pendingUntil) {
    return { label: 'Migré', bg: '#f6ffed', color: '#389e0d', border: '#b7eb8f' };
  }
  if (row.pendingUntil) {
    if (row.migrationEmail1dSentAt) {
      return { label: 'Planifiée · J-1 envoyé', bg: '#fff1f0', color: '#cf1322', border: '#ffa39e' };
    }
    if (row.migrationEmail3dSentAt) {
      return { label: 'Planifiée · J-3 envoyé', bg: '#fff2e8', color: '#ad4e00', border: '#ffbb96' };
    }
    if (row.migrationEmail30dSentAt) {
      return { label: 'Planifiée · J-30 envoyé', bg: '#fff7e6', color: '#d46b08', border: '#ffd591' };
    }
    return { label: `Planifiée · ${shortDate(row.pendingUntil)}`, bg: '#fff7e6', color: '#d46b08', border: '#ffd591' };
  }
  if (row.hasPackInPricingAccounts) {
    return { label: 'Packs', bg: '#e6f4ff', color: '#0958d9', border: '#91caff' };
  }
  return { label: 'Ancien prix', bg: '#f5f5f5', color: '#595959', border: '#d9d9d9' };
}

function getGroupRank(row: AccountRow): number {
  if (row.migrationSkippedAt) return 2;
  if (row.onNewPricing && !row.pendingUntil) return 1;
  return 0;
}

function getStatusKey(row: AccountRow): 'to_treat' | 'pending' | 'migrated' | 'skipped' {
  if (row.migrationSkippedAt) return 'skipped';
  if (row.onNewPricing && !row.pendingUntil) return 'migrated';
  if (row.pendingUntil) return 'pending';
  return 'to_treat';
}

const ACCOUNT_TYPES = [
  'PAID',
  'LEAD',
  'LEAD_EXPIRED',
  'CHURN',
  'BLOCKED',
  'FREE',
  'FREEMIUM',
  'ONBOARDING',
  'TRIAL',
  'DEMO',
];

type SubscriptionBillingPeriodFilter = 'monthly' | 'yearly' | undefined;
type MigrationStatusFilter = 'to_treat' | 'pending' | 'migrated' | 'skipped';
type TemplateFilter = 'large' | 'mid' | 'small';

const ACCOUNTS_PATH = '/app/super-admin/accounts';

const AppSuperAdminPricingMigrationPage: React.FC = () => {
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [search, setSearch] = useState('');
  const [subscriptionBillingPeriod, setSubscriptionBillingPeriod] = useState<SubscriptionBillingPeriodFilter>(
    undefined,
  );
  const [statuses, setStatuses] = useState<MigrationStatusFilter[]>([]);
  const [templates, setTemplates] = useState<TemplateFilter[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalRow, setModalRow] = useState<AccountRow | null>(null);

  const fetchAccounts = useCallback(() => {
    setLoading(true);
    Axios.get<AccountRow[]>(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/pricing/accounts`)
      .then(({ data }) => setAccounts(Array.isArray(data) ? data : []))
      .catch(handleError)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const openSwitchModal = (row: AccountRow, e: React.MouseEvent) => {
    e.stopPropagation();
    setModalRow(row);
    setModalVisible(true);
  };

  const handleUnskip = (row: AccountRow) => {
    Axios.delete(
      `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/pricing/accounts/${row.accountId}/skip-migration`,
    )
      .then(() => {
        message.success('Skip annulé');
        fetchAccounts();
      })
      .catch(handleError);
  };

  const columns: ColumnsType<AccountRow> = [
    {
      key: 'ids',
      title: 'IDs',
      width: 100,
      render: (_: unknown, row: AccountRow) => (
        <div style={{ fontSize: 12, lineHeight: 1.3 }}>
          <div>#{row.accountId}</div>
          <div style={{ color: '#8c8c8c' }}>cust {row.customerId ?? '—'}</div>
        </div>
      ),
      sorter: (a: AccountRow, b: AccountRow) => {
        const na = parseInt(String(a.accountId ?? ''), 10);
        const nb = parseInt(String(b.accountId ?? ''), 10);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
        return String(a.accountId ?? '').localeCompare(String(b.accountId ?? ''));
      },
    },
    {
      key: 'accountName',
      dataIndex: 'accountName',
      title: 'Compte',
      render: (name: string, row: AccountRow) => name || row.accountId,
    },
    {
      key: 'status',
      title: 'Status',
      width: 200,
      render: (_: unknown, row: AccountRow) => {
        const s = getMigrationStatus(row);
        return (
          <span
            style={{
              display: 'inline-block',
              fontSize: 11,
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 10,
              background: s.bg,
              color: s.color,
              border: `1px solid ${s.border}`,
              whiteSpace: 'nowrap',
            }}
          >
            {s.label}
          </span>
        );
      },
    },
    {
      key: 'subscriptionBillingPeriod',
      dataIndex: 'subscriptionBillingPeriod',
      title: 'Abonnement',
      width: 110,
      render: (v: 'yearly' | 'monthly' | null) => (v === 'yearly' ? 'Yearly' : v === 'monthly' ? 'Monthly' : '—'),
    },
    {
      key: 'nextBillingDate',
      dataIndex: 'nextBillingDate',
      title: 'Renouv.',
      width: 110,
      render: (date: string | null | undefined) => {
        if (!date) return '—';
        const d = new Date(date);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('fr-BE', { day: '2-digit', month: '2-digit', year: 'numeric' });
      },
      sorter: (a: AccountRow, b: AccountRow) => {
        const ta = a.nextBillingDate ? new Date(a.nextBillingDate).getTime() : 0;
        const tb = b.nextBillingDate ? new Date(b.nextBillingDate).getTime() : 0;
        return ta - tb;
      },
    },
    {
      key: 'oldMrrFormatted',
      dataIndex: 'oldMrrFormatted',
      title: 'Ancien MRR',
      width: 120,
      render: (_: unknown, row: AccountRow) => row.oldMrrFormatted ?? '—',
      sorter: (a: AccountRow, b: AccountRow) => (a.oldMrrCentimes ?? 0) - (b.oldMrrCentimes ?? 0),
    },
    {
      key: 'forecastMrrFormatted',
      dataIndex: 'forecastMrrFormatted',
      title: 'Forecast MRR',
      width: 180,
      render: (_: unknown, row: AccountRow) => {
        const forecastMrr = row.forecastMrrCentimes ?? 0;
        const oldMrr = row.oldMrrCentimes ?? 0;
        const hasForecast = row.forecastMrrCentimes != null && row.forecastMrrCentimes > 0;
        if (!hasForecast) return row.forecastMrrFormatted ?? '—';
        const diffCentimes = forecastMrr - oldMrr;
        const diffPercent = oldMrr > 0 ? (diffCentimes / oldMrr) * 100 : 100;
        const sign = diffCentimes >= 0 ? '+' : '-';
        const color = diffCentimes > 0 ? '#389e0d' : diffCentimes < 0 ? '#cf1322' : '#595959';
        return (
          <span>
            {row.forecastMrrFormatted ?? formatEur(forecastMrr)}
            <span style={{ marginLeft: 8, fontSize: 12, color }}>
              {sign}
              {Math.abs(diffPercent).toFixed(2)} % ({sign}
              {formatEur(Math.abs(diffCentimes))})
            </span>
          </span>
        );
      },
      sorter: (a: AccountRow, b: AccountRow) => (a.forecastMrrCentimes ?? 0) - (b.forecastMrrCentimes ?? 0),
    },
    {
      key: 'newMrrFormatted',
      dataIndex: 'newMrrFormatted',
      title: 'Nouveau MRR',
      width: 180,
      render: (_: unknown, row: AccountRow) => {
        if (!row.onNewPricing || row.newMrrCentimes == null) return '—';
        const newMrr = row.newMrrCentimes;
        const oldMrr = row.oldMrrCentimes ?? 0;
        const hasNewMrr = newMrr > 0;
        if (!hasNewMrr) return row.newMrrFormatted ?? formatEur(0);
        const diffCentimes = newMrr - oldMrr;
        const diffPercent = oldMrr > 0 ? (diffCentimes / oldMrr) * 100 : 100;
        const sign = diffCentimes >= 0 ? '+' : '-';
        const color = diffCentimes > 0 ? '#389e0d' : diffCentimes < 0 ? '#cf1322' : '#595959';
        return (
          <span>
            {row.newMrrFormatted ?? formatEur(newMrr)}
            <span style={{ marginLeft: 8, fontSize: 12, color }}>
              {sign}
              {Math.abs(diffPercent).toFixed(2)} % ({sign}
              {formatEur(Math.abs(diffCentimes))})
            </span>
          </span>
        );
      },
      sorter: (a: AccountRow, b: AccountRow) => (a.newMrrCentimes ?? 0) - (b.newMrrCentimes ?? 0),
    },
    {
      key: 'totalInvoicedFormatted',
      dataIndex: 'totalInvoicedFormatted',
      title: 'Total facturé (HTVA)',
      width: 150,
      sorter: (a: AccountRow, b: AccountRow) => (a.totalInvoicedCentimes ?? 0) - (b.totalInvoicedCentimes ?? 0),
    },
    {
      key: 'action',
      title: 'Actions',
      width: 170,
      render: (_: unknown, row: AccountRow) => (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
          <Button
            type={row.onNewPricing ? 'default' : 'primary'}
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              window.open(`${ACCOUNTS_PATH}/${row.accountId}/${row.departmentId}`, '_blank');
            }}
          >
            Admin
          </Button>
          {row.migrationSkippedAt && (
            <Popconfirm
              title="Annuler le skip de ce compte ?"
              okText="Oui"
              cancelText="Non"
              onConfirm={() => handleUnskip(row)}
            >
              <Button size="small" danger>
                Annuler skip
              </Button>
            </Popconfirm>
          )}
        </div>
      ),
    },
  ];

  const totalOldMrrCentimes = accounts.reduce((s, r) => s + (r.oldMrrCentimes ?? 0), 0);
  // Forecast MRR total: par client priorité forecast > effective nouveau > ancien
  const totalForecastMrrCentimes = accounts.reduce((s, r) => {
    const value = r.forecastMrrCentimes ?? r.effectiveNewMrrCentimes ?? r.oldMrrCentimes ?? 0;
    return s + value;
  }, 0);
  // Nouveau MRR total: par compte = new si déjà migré, sinon forecast, sinon ancien (ne peut pas être 0 si des comptes existent)
  const totalNewMrrCentimes = accounts.reduce((s, r) => s + (r.effectiveNewMrrCentimes ?? 0), 0);
  const mrrDiffForecastCentimes = totalForecastMrrCentimes - totalOldMrrCentimes;
  const mrrDiffForecastPercent =
    totalOldMrrCentimes > 0
      ? (mrrDiffForecastCentimes / totalOldMrrCentimes) * 100
      : totalForecastMrrCentimes > 0
      ? 100
      : 0;
  const mrrDiffForecastSign = mrrDiffForecastPercent >= 0 ? '+' : '-';
  const mrrDiffForecastColor =
    mrrDiffForecastCentimes > 0 ? '#389e0d' : mrrDiffForecastCentimes < 0 ? '#cf1322' : '#595959';

  const mrrDiffNewCentimes = totalNewMrrCentimes - totalOldMrrCentimes;
  const mrrDiffNewPercent =
    totalOldMrrCentimes > 0 ? (mrrDiffNewCentimes / totalOldMrrCentimes) * 100 : totalNewMrrCentimes > 0 ? 100 : 0;
  const mrrDiffNewSign = mrrDiffNewPercent >= 0 ? '+' : '-';
  const mrrDiffNewColor = mrrDiffNewCentimes > 0 ? '#389e0d' : mrrDiffNewCentimes < 0 ? '#cf1322' : '#595959';

  const query = search.trim().toLowerCase();
  const filteredAccounts = accounts.filter((row) => {
    if (query) {
      const haystack = [row.accountName, row.accountId, row.customerId, row.email]
        .map((v) => String(v ?? '').toLowerCase())
        .join(' ');
      if (!haystack.includes(query)) return false;
    }
    if (subscriptionBillingPeriod && row.subscriptionBillingPeriod !== subscriptionBillingPeriod) {
      return false;
    }
    if (statuses.length && !statuses.includes(getStatusKey(row))) {
      return false;
    }
    if (templates.length) {
      if (!row.pendingUntil || !row.migrationEmailTemplate || !templates.includes(row.migrationEmailTemplate)) {
        return false;
      }
    }
    return true;
  });

  const sortedAccounts = [...filteredAccounts].sort((a, b) => {
    const ra = getGroupRank(a);
    const rb = getGroupRank(b);
    if (ra !== rb) return ra - rb;
    return (b.totalInvoicedCentimes ?? 0) - (a.totalInvoicedCentimes ?? 0);
  });

  return (
    <ContainerView>
      <HeaderStyled>
        <div className="header-left">
          <h2>Nouveau pricing</h2>
          <SummaryRow>
            <span>
              Ancien MRR : <strong>{formatEur(totalOldMrrCentimes)}</strong>
            </span>
            <span>
              Forecast MRR : <strong>{formatEur(totalForecastMrrCentimes)}</strong>
            </span>
            <span style={{ color: mrrDiffForecastColor }}>
              ({mrrDiffForecastPercent.toFixed(2)} % | {mrrDiffForecastSign}
              {formatEur(Math.abs(mrrDiffForecastCentimes))})
            </span>
            <span>
              Nouveau MRR : <strong>{formatEur(totalNewMrrCentimes)}</strong>
            </span>
            <span style={{ color: mrrDiffNewColor }}>
              ({mrrDiffNewPercent.toFixed(2)} % | {mrrDiffNewSign}
              {formatEur(Math.abs(mrrDiffNewCentimes))})
            </span>
          </SummaryRow>
        </div>
        <div className="filters">
          <Input
            placeholder="Rechercher (compte, account ID, customer ID, email)"
            allowClear
            style={{ minWidth: 280 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select<SubscriptionBillingPeriodFilter>
            placeholder="Abonnement"
            allowClear
            value={subscriptionBillingPeriod ?? null}
            onChange={(v) => setSubscriptionBillingPeriod(v ?? undefined)}
            options={[
              { label: 'Monthly', value: 'monthly' },
              { label: 'Yearly', value: 'yearly' },
            ]}
          />
          <Select
            mode="multiple"
            placeholder="Statut"
            allowClear
            style={{ minWidth: 220 }}
            value={statuses}
            onChange={(v) => setStatuses(Array.isArray(v) ? (v as MigrationStatusFilter[]) : [])}
            options={[
              { label: 'À traiter', value: 'to_treat' },
              { label: 'Planifiée', value: 'pending' },
              { label: 'Migré', value: 'migrated' },
              { label: 'Skipped', value: 'skipped' },
            ]}
          />
          <Select
            mode="multiple"
            placeholder="Template mail"
            allowClear
            style={{ minWidth: 180 }}
            value={templates}
            onChange={(v) => setTemplates(Array.isArray(v) ? (v as TemplateFilter[]) : [])}
            options={[
              { label: 'Grand compte', value: 'large' },
              { label: 'Mid-market', value: 'mid' },
              { label: 'Petit compte', value: 'small' },
            ]}
          />
        </div>
      </HeaderStyled>
      <Table<AccountRow>
        columns={columns}
        dataSource={sortedAccounts}
        rowKey={(r) => `${r.accountId}-${r.departmentId}`}
        loading={loading}
        size="small"
        pagination={{ pageSize: 50 }}
        onRow={(record) => ({
          onClick: () => {
            setModalRow(record);
            setModalVisible(true);
          },
          style: {
            cursor: 'pointer',
            ...(record.pendingUntil ? { background: '#fff7e6' } : {}),
          },
        })}
      />
      {modalRow && (
        <ModalSwitchToNewPricing
          visible={modalVisible}
          onClose={() => {
            setModalVisible(false);
            setModalRow(null);
          }}
          onSuccess={fetchAccounts}
          accountId={String(modalRow.accountId)}
          accountName={String(modalRow.accountName || modalRow.accountId)}
          departmentId={String(modalRow.departmentId)}
        />
      )}
    </ContainerView>
  );
};

const HeaderStyled = styled.header`
  padding: 25px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;

  .header-left {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  h2 {
    font-weight: bold;
    margin: 0;
  }

  .filters {
    display: flex;
    align-items: center;
    gap: 10px;
  }
`;

const SummaryRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 13px;
  color: #595959;

  strong {
    color: #262626;
  }
`;

export default AppSuperAdminPricingMigrationPage;
