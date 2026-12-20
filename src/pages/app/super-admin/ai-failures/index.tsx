import ContainerView from '@/layouts/ContainerView';
import { ReloadOutlined } from '@ant-design/icons';
import { Button, DatePicker, Space, Spin, Table, Tag, Tooltip } from 'antd';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip as ChartTooltip,
} from 'chart.js';
import Axios from 'axios';
import moment, { Moment } from 'moment';
import React, { useEffect, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import styled from 'styled-components';
import AiSubNav from '../AiSubNav';

ChartJS.register(CategoryScale, LinearScale, BarElement, ChartTooltip, Legend);

interface Props {
  className?: string;
}

const { RangePicker } = DatePicker;
const BASE = `${process.env.REACT_APP_API_URL}/v3`;
const RED = '#e5484d';
const int = (n: number) => Number(n || 0).toLocaleString('fr-BE');

interface FailureRow {
  id: number;
  created_at: string;
  account_id: number | null;
  account_name: string | null;
  department_name: string | null;
  model: string | null;
  status: string;
  question: string | null;
  error: string | null;
}

interface FailuresData {
  total: number;
  by_reason: { reason: string; n: number }[];
  rows: FailureRow[];
}

const AppSuperAdminAiFailuresPage: React.FC<Props> = ({ className }) => {
  const [from, setFrom] = useState<Moment>(moment().subtract(30, 'days'));
  const [to, setTo] = useState<Moment>(moment());
  const [data, setData] = useState<FailuresData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchData = () => {
    setLoading(true);
    Axios.get(`${BASE}/admin/ai-usage/failures`, {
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

  const reasonChart = {
    labels: (data?.by_reason || []).map((r) => r.reason),
    datasets: [
      {
        label: 'Échecs',
        data: (data?.by_reason || []).map((r) => r.n),
        backgroundColor: 'rgba(229,72,77,.7)',
      },
    ],
  };

  const columns = [
    {
      title: 'Date',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      render: (d: string) => (d ? new Date(d).toLocaleString('fr-BE') : ''),
    },
    {
      title: 'Compte',
      dataIndex: 'account_name',
      key: 'account_name',
      width: 180,
      ellipsis: true,
      render: (n: string | null, row: FailureRow) => n || (row.account_id ? `#${row.account_id}` : '-'),
    },
    {
      title: 'Question',
      dataIndex: 'question',
      key: 'question',
      ellipsis: { showTitle: true },
      render: (q: string | null) => q || '-',
    },
    {
      title: 'Erreur',
      dataIndex: 'error',
      key: 'error',
      width: 260,
      render: (e: string | null) => (
        <Tooltip title={e || ''}>
          <Tag color="red" style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {e || 'erreur'}
          </Tag>
        </Tooltip>
      ),
    },
    { title: 'Modèle', dataIndex: 'model', key: 'model', width: 130, ellipsis: true, render: (m: string | null) => m || '-' },
  ];

  return (
    <ContainerView className={className}>
      <div className="wrap">
        <AiSubNav />
        <div className="intro">
          Requêtes Shyftie en échec sur la période : {data ? <b style={{ color: RED }}>{int(data.total)}</b> : '-'} échec(s).
        </div>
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
          <div className="card">
            <div className="card-title">Répartition par raison</div>
            <div style={{ height: Math.max(160, (data?.by_reason?.length || 1) * 44) }}>
              <Bar
                data={reasonChart}
                options={{
                  indexAxis: 'y' as const,
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
          </div>

          <div className="card">
            <div className="card-title">Requêtes ratées</div>
            <Table
              rowKey="id"
              columns={columns as any}
              dataSource={data?.rows || []}
              pagination={{ pageSize: 25, showSizeChanger: false }}
              size="small"
            />
          </div>
        </Spin>
      </div>
    </ContainerView>
  );
};

export default styled(AppSuperAdminAiFailuresPage)`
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
  .card {
    background: #fff;
    border: 1px solid #e6eaef;
    border-radius: 10px;
    padding: 16px;
    margin-bottom: 16px;
  }
  .card-title {
    font-weight: 600;
    margin-bottom: 12px;
  }
`;
