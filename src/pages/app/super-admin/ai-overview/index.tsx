import ContainerView from '@/layouts/ContainerView';
import { ReloadOutlined } from '@ant-design/icons';
import { Button, DatePicker, Space, Spin, Table } from 'antd';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip as ChartTooltip,
} from 'chart.js';
import Axios from 'axios';
import moment, { Moment } from 'moment';
import React, { useEffect, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import styled from 'styled-components';
import AiSubNav from '../AiSubNav';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  ChartTooltip,
  Legend,
);

interface Props {
  className?: string;
}

const { RangePicker } = DatePicker;
const BASE = `${process.env.REACT_APP_API_URL}/v3`;
const GREEN = '#00A651';
const RED = '#e5484d';
const BLUE = '#3b82f6';
const PALETTE = [GREEN, BLUE, '#f59e0b', '#8b5cf6', RED, '#14b8a6', '#ec4899', '#64748b'];

const int = (n: number) => Number(n || 0).toLocaleString('fr-BE');
const eur = (n: number) => `€${Number(n || 0).toLocaleString('fr-BE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

interface Overview {
  kpis: {
    requests: number;
    accounts: number;
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
    cost_eur: number;
    avg_process_s: number;
    success: number;
    success_rate: number;
    feedback_up: number;
    feedback_down: number;
    rated: number;
    quality_rate: number | null;
    handoffs?: number;
  };
  daily: {
    day: string;
    requests: number;
    tokens: number;
    cost_eur: number;
    success: number;
    failed: number;
    feedback_up: number;
    feedback_down: number;
  }[];
  by_status: { status: string; n: number }[];
  by_model: { model: string; requests: number; tokens: number; cost_eur: number }[];
  top_accounts: { account_id: number; account_name: string; requests: number; tokens: number; cost_eur: number }[];
  by_tool: { tool: string; n: number }[];
}

const AppSuperAdminAiOverviewPage: React.FC<Props> = ({ className }) => {
  const [from, setFrom] = useState<Moment>(moment().subtract(30, 'days'));
  const [to, setTo] = useState<Moment>(moment());
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchData = () => {
    setLoading(true);
    Axios.get(`${BASE}/admin/ai-usage/overview`, {
      params: { from: from.format('YYYY-MM-DD'), to: to.format('YYYY-MM-DD') },
    })
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const k = data?.kpis;
  const cards = [
    { label: 'Requêtes', value: int(k?.requests || 0) },
    { label: 'Coût', value: eur(k?.cost_eur || 0) },
    { label: 'Taux de succès', value: `${k?.success_rate ?? 0}%` },
    {
      label: 'Qualité (👍)',
      value: k?.quality_rate != null ? `${k.quality_rate}%` : '-',
      sub: k?.rated ? `${int(k.feedback_up)} / ${int(k.rated)} avis` : 'aucun avis',
    },
    {
      // Réponses depuis lesquelles l'utilisateur a ouvert le chat avec l'équipe (bloc handoff).
      label: 'Passages au support',
      value: int(k?.handoffs || 0),
      sub: k?.requests ? `${Math.round(((k.handoffs || 0) / k.requests) * 1000) / 10}% des requêtes` : undefined,
    },
    { label: 'Comptes actifs', value: int(k?.accounts || 0) },
    { label: 'Tokens', value: int(k?.total_tokens || 0) },
    { label: 'Temps moyen', value: k?.avg_process_s ? `${k.avg_process_s} s` : '-' },
  ];

  const labels = (data?.daily || []).map((d) => moment(d.day).format('DD/MM'));

  const requestsChart = {
    labels,
    datasets: [
      {
        label: 'Réussies',
        data: (data?.daily || []).map((d) => d.success),
        borderColor: GREEN,
        backgroundColor: 'rgba(0,166,81,.12)',
        fill: true,
        tension: 0.3,
      },
      {
        label: 'Ratées',
        data: (data?.daily || []).map((d) => d.failed),
        borderColor: RED,
        backgroundColor: 'rgba(229,72,77,.12)',
        fill: true,
        tension: 0.3,
      },
      {
        label: '👍 Avis positifs',
        data: (data?.daily || []).map((d) => d.feedback_up),
        borderColor: BLUE,
        backgroundColor: 'rgba(59,130,246,.0)',
        borderDash: [5, 4],
        fill: false,
        tension: 0.3,
      },
    ],
  };

  const costChart = {
    labels,
    datasets: [
      {
        label: 'Coût (€)',
        data: (data?.daily || []).map((d) => d.cost_eur),
        borderColor: BLUE,
        backgroundColor: 'rgba(59,130,246,.5)',
      },
    ],
  };

  const statusChart = {
    labels: (data?.by_status || []).map((s) => s.status),
    datasets: [
      {
        data: (data?.by_status || []).map((s) => s.n),
        backgroundColor: (data?.by_status || []).map((s) => (s.status === 'success' ? GREEN : s.status === 'pending' ? BLUE : RED)),
      },
    ],
  };

  const modelChart = {
    labels: (data?.by_model || []).map((m) => m.model),
    datasets: [
      {
        label: 'Requêtes',
        data: (data?.by_model || []).map((m) => m.requests),
        backgroundColor: (data?.by_model || []).map((_, i) => PALETTE[i % PALETTE.length]),
      },
    ],
  };

  const toolChart = {
    labels: (data?.by_tool || []).map((t) => t.tool),
    datasets: [
      {
        label: 'Appels',
        data: (data?.by_tool || []).map((t) => t.n),
        backgroundColor: GREEN,
      },
    ],
  };

  const topColumns = [
    { title: '#', key: 'rank', width: 50, render: (_: unknown, __: unknown, i: number) => i + 1 },
    { title: 'Compte', dataIndex: 'account_name', key: 'account_name', ellipsis: true },
    { title: 'Requêtes', dataIndex: 'requests', key: 'requests', width: 110, render: (n: number) => int(n) },
    { title: 'Tokens', dataIndex: 'tokens', key: 'tokens', width: 130, render: (n: number) => int(n) },
    { title: 'Coût', dataIndex: 'cost_eur', key: 'cost_eur', width: 110, render: (n: number) => eur(n) },
  ];

  return (
    <ContainerView className={className}>
      <div className="wrap">
        <AiSubNav />
        <div className="intro">Vue d&apos;ensemble de l&apos;usage de Shyftie (IA) sur la période.</div>
        <div className="controls">
          <Space wrap>
            <RangePicker
              value={[from, to]}
              onChange={(v) => {
                if (v && v[0] && v[1]) {
                  setFrom(v[0]);
                  setTo(v[1]);
                }
              }}
              allowClear={false}
            />
            <Button icon={<ReloadOutlined />} onClick={fetchData}>
              Rafraîchir
            </Button>
          </Space>
        </div>

        <Spin spinning={loading}>
          <div className="kpis">
            {cards.map((c) => (
              <div className="kpi" key={c.label}>
                <div className="kpi-value">{c.value}</div>
                <div className="kpi-label">{c.label}</div>
                {'sub' in c && (c as { sub?: string }).sub ? (
                  <div className="kpi-sub">{(c as { sub?: string }).sub}</div>
                ) : null}
              </div>
            ))}
          </div>

          <div className="charts">
            <div className="card wide">
              <div className="card-title">Requêtes par jour (réussies / ratées)</div>
              <div style={{ height: 280 }}>
                <Line data={requestsChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
              </div>
            </div>
            <div className="card wide">
              <div className="card-title">Coût par jour</div>
              <div style={{ height: 280 }}>
                <Bar data={costChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
              </div>
            </div>
            <div className="card">
              <div className="card-title">Statuts</div>
              <div style={{ height: 280 }}>
                <Doughnut data={statusChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
              </div>
            </div>
            <div className="card">
              <div className="card-title">Requêtes par modèle</div>
              <div style={{ height: 280 }}>
                <Bar data={modelChart} options={{ indexAxis: 'y' as const, responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Tools les plus appelés</div>
            {(data?.by_tool?.length || 0) === 0 ? (
              <div style={{ color: '#9aa4b0', fontSize: 13 }}>
                Pas encore de données : les tools sont enregistrés à partir des nouvelles requêtes.
              </div>
            ) : (
              <div style={{ height: Math.max(160, (data?.by_tool?.length || 1) * 30) }}>
                <Bar
                  data={toolChart}
                  options={{
                    indexAxis: 'y' as const,
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                  }}
                />
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title">Top 10 des comptes</div>
            <Table
              rowKey="account_id"
              columns={topColumns as any}
              dataSource={data?.top_accounts || []}
              pagination={false}
              size="small"
            />
          </div>
        </Spin>
      </div>
    </ContainerView>
  );
};

export default styled(AppSuperAdminAiOverviewPage)`
  .wrap {
    padding: 16px 20px 40px;
  }
  .intro {
    color: #7f8894;
    margin-bottom: 12px;
  }
  .controls {
    margin-bottom: 16px;
  }
  .kpis {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 12px;
    margin-bottom: 16px;
  }
  @media (max-width: 1400px) {
    .kpis {
      grid-template-columns: repeat(4, 1fr);
    }
  }
  @media (max-width: 800px) {
    .kpis {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  .kpi {
    background: #fff;
    border: 1px solid #eef1f5;
    border-radius: 12px;
    padding: 16px 12px;
    text-align: center;
    box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04), 0 6px 16px rgba(16, 24, 40, 0.06);
    transition: box-shadow 150ms ease, transform 150ms ease;
  }
  .kpi:hover {
    box-shadow: 0 2px 4px rgba(16, 24, 40, 0.06), 0 10px 24px rgba(16, 24, 40, 0.09);
    transform: translateY(-1px);
  }
  .kpi-value {
    font-size: 24px;
    font-weight: 700;
    color: ${GREEN};
  }
  .kpi-label {
    font-size: 12px;
    color: #7f8894;
    margin-top: 4px;
  }
  .kpi-sub {
    font-size: 11px;
    color: #9aa4b0;
    margin-top: 2px;
  }
  .charts {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 16px;
    margin-bottom: 16px;
  }
  @media (max-width: 1100px) {
    .charts {
      grid-template-columns: 1fr;
    }
  }
  .card {
    background: #fff;
    border: 1px solid #e6eaef;
    border-radius: 10px;
    padding: 16px;
    margin-bottom: 16px;
  }
  .card.wide {
    grid-column: 1 / -1;
  }
  .card-title {
    font-weight: 600;
    margin-bottom: 12px;
  }
`;
