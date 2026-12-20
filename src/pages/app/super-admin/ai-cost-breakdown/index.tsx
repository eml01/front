import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import { ReloadOutlined } from '@ant-design/icons';
import { Button, Card, DatePicker, message, Space, Table } from 'antd';
import Axios from 'axios';
import moment, { Moment } from 'moment';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import AiSubNav from '../AiSubNav';

interface Props {
  className?: string;
}

interface ModelRow {
  model: string;
  requests: number;
  input_tokens: number;
  output_tokens: number;
  tokens: number;
  cost: number;
}

interface DayRow {
  day: string;
  requests: number;
  tokens: number;
  cost: number;
}

interface Totals {
  requests: number;
  input_tokens: number;
  output_tokens: number;
  tokens: number;
  cost: number;
}

interface CostRow {
  id: number;
  model: string;
  provider: string | null;
  input_cost_per_million: number;
  output_cost_per_million: number;
  currency: string;
  active: boolean;
}

const BASE = `${process.env.REACT_APP_API_URL}/v3`;
const { RangePicker } = DatePicker;

const usd = (n: number | string | null | undefined, digits = 4) => `$${Number(n || 0).toFixed(digits)}`;
const int = (n: number | string | null | undefined) => Number(n || 0).toLocaleString('fr-BE');

const AppSuperAdminAiCostBreakdownPage: React.FC<Props> = ({ className }) => {
  const [from, setFrom] = useState<Moment>(moment().subtract(30, 'days'));
  const [to, setTo] = useState<Moment>(moment());
  const [loading, setLoading] = useState<boolean>(false);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [byModel, setByModel] = useState<ModelRow[]>([]);
  const [byDay, setByDay] = useState<DayRow[]>([]);
  const [costs, setCosts] = useState<CostRow[]>([]);

  const fetchData = () => {
    setLoading(true);
    Axios.get(`${BASE}/admin/ai-usage/cost-breakdown`, {
      params: { from: from.format('YYYY-MM-DD'), to: to.format('YYYY-MM-DD') },
    })
      .then(({ data }) => {
        setTotals(data.totals || null);
        setByModel(data.by_model || []);
        setByDay(data.by_day || []);
      })
      .catch(() => message.error('Impossible de charger les coûts.'))
      .finally(() => setLoading(false));
  };

  const fetchCosts = () => {
    Axios.get(`${BASE}/admin/ai-costs`)
      .then(({ data }) => setCosts(data.costs || []))
      .catch(() => undefined);
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);

  useEffect(() => {
    fetchCosts();
  }, []);

  const modelColumns = [
    { title: 'Modèle', dataIndex: 'model', key: 'model' },
    { title: 'Requêtes', dataIndex: 'requests', key: 'requests', width: 110, render: (n: number) => int(n) },
    { title: 'Tokens in', dataIndex: 'input_tokens', key: 'input_tokens', width: 130, render: (n: number) => int(n) },
    { title: 'Tokens out', dataIndex: 'output_tokens', key: 'output_tokens', width: 130, render: (n: number) => int(n) },
    {
      title: 'Coût (USD)',
      dataIndex: 'cost',
      key: 'cost',
      width: 130,
      render: (n: number) => <strong>{usd(n)}</strong>,
    },
  ];

  const dayColumns = [
    { title: 'Jour', dataIndex: 'day', key: 'day', render: (d: string) => (d ? d.substring(0, 10) : '') },
    { title: 'Requêtes', dataIndex: 'requests', key: 'requests', width: 110, render: (n: number) => int(n) },
    { title: 'Tokens', dataIndex: 'tokens', key: 'tokens', width: 130, render: (n: number) => int(n) },
    { title: 'Coût (USD)', dataIndex: 'cost', key: 'cost', width: 130, render: (n: number) => usd(n) },
  ];

  const costColumns = [
    { title: 'Modèle', dataIndex: 'model', key: 'model' },
    { title: 'Provider', dataIndex: 'provider', key: 'provider', width: 130 },
    {
      title: 'Entrée ($/1M)',
      dataIndex: 'input_cost_per_million',
      key: 'input_cost_per_million',
      width: 140,
      render: (n: number) => usd(n, 3),
    },
    {
      title: 'Sortie ($/1M)',
      dataIndex: 'output_cost_per_million',
      key: 'output_cost_per_million',
      width: 140,
      render: (n: number) => usd(n, 3),
    },
    {
      title: 'Actif',
      dataIndex: 'active',
      key: 'active',
      width: 80,
      render: (a: boolean) => (a ? 'Oui' : 'Non'),
    },
  ];

  return (
    <ContainerView>
      <TableView className={className}>
        <div style={{ padding: '16px 20px 0' }}>
          <AiSubNav />
        </div>
        <header>
          <h2>IA - Cost Breakdown</h2>
        </header>

        <div className="intro">
          Coût provider (USD) de l&apos;AI agent, calculé par requête depuis la grille tarifaire par modèle. Aujourd&apos;hui
          non refacturé aux clients.
        </div>

        <div className="controls">
          <Space wrap>
            <RangePicker
              allowClear={false}
              value={[from, to]}
              onChange={(vals) => {
                if (vals && vals[0] && vals[1]) {
                  setFrom(vals[0]);
                  setTo(vals[1]);
                }
              }}
              format="DD/MM/YYYY"
            />
            <Button icon={<ReloadOutlined />} onClick={fetchData}>
              Rafraîchir
            </Button>
          </Space>
        </div>

        <div className="cards">
          <Card size="small">
            <div className="card-label">Coût total</div>
            <div className="card-value">{usd(totals?.cost, 2)}</div>
          </Card>
          <Card size="small">
            <div className="card-label">Requêtes</div>
            <div className="card-value">{int(totals?.requests)}</div>
          </Card>
          <Card size="small">
            <div className="card-label">Tokens in</div>
            <div className="card-value">{int(totals?.input_tokens)}</div>
          </Card>
          <Card size="small">
            <div className="card-label">Tokens out</div>
            <div className="card-value">{int(totals?.output_tokens)}</div>
          </Card>
        </div>

        <h3 className="section">Par modèle</h3>
        <Table
          rowKey="model"
          size="small"
          loading={loading}
          columns={modelColumns as any}
          dataSource={byModel}
          pagination={false}
        />

        <h3 className="section">Par jour</h3>
        <Table
          rowKey="day"
          size="small"
          loading={loading}
          columns={dayColumns as any}
          dataSource={byDay}
          pagination={{ defaultPageSize: 15, showSizeChanger: true, pageSizeOptions: ['15', '31', '90'] }}
        />

        <h3 className="section">Grille tarifaire (ai_costs)</h3>
        <Table
          rowKey="id"
          size="small"
          columns={costColumns as any}
          dataSource={costs}
          pagination={false}
        />
      </TableView>
    </ContainerView>
  );
};

export default styled(AppSuperAdminAiCostBreakdownPage)`
  .intro {
    padding: 0 20px 12px;
    color: rgba(0, 0, 0, 0.55);
  }
  .controls {
    padding: 0 20px 16px;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    padding: 0 20px 8px;
    @media (max-width: 900px) {
      grid-template-columns: 1fr 1fr;
    }
    .card-label {
      font-size: 12px;
      color: rgba(0, 0, 0, 0.55);
    }
    .card-value {
      font-size: 22px;
      font-weight: 600;
    }
  }
  .section {
    padding: 16px 20px 8px;
    margin: 0;
  }
  .ant-table-wrapper {
    padding: 0 20px 8px;
  }
`;
