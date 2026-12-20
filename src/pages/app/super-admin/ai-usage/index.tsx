import { ShyftieAnswer } from '@/components/ai-agent/ShyftieBlocks';
import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import { ReloadOutlined } from '@ant-design/icons';
import { Button, DatePicker, Input, message, Modal, Select, Space, Spin, Table, Tag } from 'antd';
import Axios from 'axios';
import moment, { Moment } from 'moment';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import AiSubNav from '../AiSubNav';

interface ConvMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ConvMeta {
  usage_id: number;
  account_id: number | null;
  department_id: number | null;
  model: string | null;
  status: string;
  created_at: string;
  session_id: string | null;
  tools_called?: string[];
  total_tokens?: number;
  message_count?: number;
}

interface Props {
  className?: string;
}

interface UsageRow {
  id: number;
  account_id: number | null;
  department_id: number | null;
  account_name: string | null;
  department_name: string | null;
  created_by: number | null;
  job_name: string;
  model: string | null;
  status: string;
  tokens: number | null;
  input_tokens: number | null;
  output_tokens: number | null;
  cost: number | null;
  cost_eur: number | null;
  process_time: number | null;
  created_at: string;
  question?: string | null;
  answer_preview?: string | null;
  error?: unknown;
  feedback?: 'up' | 'down' | null;
  feedback_reason?: string | null;
}

const BASE = `${process.env.REACT_APP_API_URL}/v3`;
const { RangePicker } = DatePicker;

const eur = (n: number | string | null | undefined) => `€${Number(n || 0).toFixed(2)}`;

const FEEDBACK_REASON_LABELS: Record<string, string> = {
  wrong: 'Faux',
  incomplete: 'Incomplet',
  not_understood: 'Pas compris',
  other: 'Autre',
};
const int = (n: number | string | null | undefined) => Number(n || 0).toLocaleString('fr-BE');

const STATUS_COLOR: Record<string, string> = {
  success: 'green',
  pending: 'blue',
  failed: 'red',
};

const AppSuperAdminAiUsagePage: React.FC<Props> = ({ className }) => {
  const [from, setFrom] = useState<Moment>(moment().subtract(30, 'days'));
  const [to, setTo] = useState<Moment>(moment());
  const [model, setModel] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [feedback, setFeedback] = useState<'up' | 'down' | undefined>(undefined);
  const [accountId, setAccountId] = useState<string>('');
  const [rows, setRows] = useState<UsageRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);
  const [loading, setLoading] = useState<boolean>(false);

  // Aperçu de conversation (popup)
  const [convOpen, setConvOpen] = useState<boolean>(false);
  const [convLoading, setConvLoading] = useState<boolean>(false);
  const [convMessages, setConvMessages] = useState<ConvMessage[]>([]);
  const [convMeta, setConvMeta] = useState<ConvMeta | null>(null);
  const [convPartial, setConvPartial] = useState<boolean>(false);

  const openConversation = (row: UsageRow) => {
    setConvOpen(true);
    setConvLoading(true);
    setConvMessages([]);
    setConvMeta(null);
    setConvPartial(false);
    Axios.get(`${BASE}/admin/ai-usage/conversation`, { params: { usage_id: row.id } })
      .then(({ data }) => {
        setConvMessages(data.messages || []);
        setConvMeta(data.meta || null);
        setConvPartial(Boolean(data.partial));
      })
      .catch(() => message.error('Impossible de charger la conversation.'))
      .finally(() => setConvLoading(false));
  };

  const fetchData = () => {
    setLoading(true);
    Axios.get(`${BASE}/admin/ai-usage`, {
      params: {
        from: from.format('YYYY-MM-DD'),
        to: to.format('YYYY-MM-DD'),
        model: model || undefined,
        status: status || undefined,
        feedback: feedback || undefined,
        account_id: accountId ? Number(accountId) : undefined,
        page,
        per_page: pageSize,
      },
    })
      .then(({ data }) => {
        setRows(data.rows || []);
        setTotal(data.total ?? (data.rows || []).length);
      })
      .catch(() => message.error('Impossible de charger les usages.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, model, status, feedback, page, pageSize]);

  const applyFilters = () => {
    setPage(1);
    fetchData();
  };

  const columns = [
    {
      title: 'Date',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 160,
      render: (d: string) => (d ? new Date(d).toLocaleString('fr-BE') : ''),
    },
    {
      title: 'Compte',
      dataIndex: 'account_name',
      key: 'account_name',
      width: 160,
      ellipsis: true,
      render: (name: string | null, row: UsageRow) => name || (row.account_id ? `#${row.account_id}` : '-'),
    },
    {
      title: 'Département',
      dataIndex: 'department_name',
      key: 'department_name',
      width: 150,
      ellipsis: true,
      render: (name: string | null, row: UsageRow) => name || (row.department_id ? `#${row.department_id}` : '-'),
    },
    {
      title: 'Question',
      dataIndex: 'question',
      key: 'question',
      ellipsis: { showTitle: true },
      width: 300,
      render: (q: unknown, row: UsageRow) => {
        // data.input est normalement une string, mais certaines lignes le stockent en objet
        // (ex: params d'un tool {shift_id}) -> on force une string pour éviter le crash React.
        const asText = (v: unknown): string => {
          if (typeof v === 'string') return v;
          if (v === null || v === undefined) return '';
          try {
            return JSON.stringify(v);
          } catch {
            return String(v);
          }
        };
        const questionText = asText(q).trim();
        const errorText = asText(row.error).trim();
        const label = questionText || (errorText ? `⚠️ ${errorText}` : '-');
        return (
          <QuestionCell type="button" title="Voir la conversation complète" onClick={() => openConversation(row)}>
            {label}
          </QuestionCell>
        );
      },
    },
    { title: 'Modèle', dataIndex: 'model', key: 'model', ellipsis: true, render: (m: string | null) => m || '-' },
    {
      title: 'Avis',
      dataIndex: 'feedback',
      key: 'feedback',
      width: 70,
      align: 'center' as const,
      render(f: 'up' | 'down' | null, row: UsageRow) {
        if (f === 'up') {
          return <span title="Utile">👍</span>;
        }
        if (f === 'down') {
          // Motif choisi par l'utilisateur après le 👎, s'il en a donné un.
          const reason = row.feedback_reason ? FEEDBACK_REASON_LABELS[row.feedback_reason] || row.feedback_reason : null;
          return (
            <span title={reason || 'Pas utile'}>
              👎{reason && <div style={{ fontSize: 11, color: '#667085' }}>{reason}</div>}
            </span>
          );
        }
        return <span style={{ color: '#c4ccd6' }}>-</span>;
      },
    },
    {
      title: 'Statut',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (s: string) => <Tag color={STATUS_COLOR[s] || 'default'}>{s}</Tag>,
    },
    { title: 'In', dataIndex: 'input_tokens', key: 'input_tokens', width: 90, render: (n: number) => int(n) },
    { title: 'Out', dataIndex: 'output_tokens', key: 'output_tokens', width: 90, render: (n: number) => int(n) },
    { title: 'Total', dataIndex: 'tokens', key: 'tokens', width: 100, render: (n: number) => int(n) },
    {
      title: 'Coût (EUR)',
      dataIndex: 'cost_eur',
      key: 'cost_eur',
      width: 120,
      render: (n: number) => eur(n),
    },
    {
      title: 'Temps',
      dataIndex: 'process_time',
      key: 'process_time',
      width: 90,
      render: (n: number | null) => (n ? `${(Number(n) / 1000).toFixed(1)} s` : ''),
    },
  ];

  return (
    <ContainerView>
      <TableView className={className}>
        <div style={{ padding: '16px 20px 0' }}>
          <AiSubNav />
        </div>
        <header>
          <h2>IA - Usage</h2>
        </header>

        <div className="intro">Détail des requêtes de l&apos;AI agent (tokens, coût, statut) sur la période.</div>

        <div className="controls">
          <Space wrap>
            <RangePicker
              allowClear={false}
              value={[from, to]}
              onChange={(vals) => {
                if (vals && vals[0] && vals[1]) {
                  setPage(1);
                  setFrom(vals[0]);
                  setTo(vals[1]);
                }
              }}
              format="DD/MM/YYYY"
            />
            <Select
              allowClear
              placeholder="Modèle"
              style={{ width: 200 }}
              value={model}
              onChange={(v) => {
                setPage(1);
                setModel(v);
              }}
              options={[
                { value: 'claude-sonnet-5-5', label: 'claude-sonnet-5-5' },
                { value: 'claude-opus-4-8', label: 'claude-opus-4-8' },
                { value: 'claude-sonnet-5', label: 'claude-sonnet-5' },
                { value: 'gpt-5', label: 'gpt-5' },
                { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash' },
                { value: 'llama-3.3-70b-versatile', label: 'llama-3.3-70b-versatile' },
                { value: 'kimi-k2-instruct', label: 'kimi-k2-instruct' },
              ]}
            />
            <Select
              allowClear
              placeholder="Statut"
              style={{ width: 140 }}
              value={status}
              onChange={(v) => {
                setPage(1);
                setStatus(v);
              }}
              options={[
                { value: 'success', label: 'success' },
                { value: 'pending', label: 'pending' },
                { value: 'failed', label: 'failed' },
              ]}
            />
            <Select
              allowClear
              placeholder="Avis"
              style={{ width: 120 }}
              value={feedback}
              onChange={(v) => {
                setPage(1);
                setFeedback(v);
              }}
              options={[
                { value: 'down', label: '👎 Pas utile' },
                { value: 'up', label: '👍 Utile' },
              ]}
            />
            <Input
              placeholder="Account ID"
              style={{ width: 130 }}
              value={accountId}
              onChange={(e) => setAccountId(e.target.value.replace(/[^0-9]/g, ''))}
              onPressEnter={applyFilters}
            />
            <Button icon={<ReloadOutlined />} onClick={applyFilters}>
              Appliquer
            </Button>
          </Space>
        </div>

        <Table
          rowKey="id"
          size="small"
          loading={loading}
          columns={columns as any}
          dataSource={rows}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: ['20', '50', '100', '200'],
            showTotal: (tt) => `${tt} requête(s)`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
        />
      </TableView>

      <Modal
        title="Conversation Shyftie"
        visible={convOpen}
        onCancel={() => setConvOpen(false)}
        footer={null}
        width={760}
        destroyOnClose
      >
        <ConvWrap>
        {convMeta && (
          <div className="conv-meta">
            {new Date(convMeta.created_at).toLocaleString('fr-BE')}
            {convMeta.account_id ? ` · compte #${convMeta.account_id}` : ''}
            {convMeta.model ? ` · ${convMeta.model}` : ''}
            {convMeta.tools_called && convMeta.tools_called.length > 0
              ? ` · tools : ${convMeta.tools_called.join(', ')}`
              : ''}
          </div>
        )}
        {convPartial && (
          <div className="conv-warning">
            Historique complet indisponible pour cette requête (antérieure au suivi de session) : seul cet échange est
            affiché.
          </div>
        )}
        <Spin spinning={convLoading}>
          <div className="conv-thread">
            {!convLoading && convMessages.length === 0 && <div className="conv-empty">Aucun message.</div>}
            {convMessages.map((m, i) =>
              m.role === 'user' ? (
                <div className="conv-row conv-row--user" key={i}>
                  <div className="conv-bubble conv-bubble--user">{m.content}</div>
                </div>
              ) : (
                <div className="conv-row conv-row--agent" key={i}>
                  <div className="conv-bubble conv-bubble--agent">
                    <ShyftieAnswer content={m.content} />
                  </div>
                </div>
              ),
            )}
          </div>
        </Spin>
        </ConvWrap>
      </Modal>
    </ContainerView>
  );
};

const QuestionCell = styled.button`
  display: block;
  width: 100%;
  border: none;
  background: transparent;
  padding: 0;
  margin: 0;
  text-align: left;
  cursor: pointer;
  color: #1f6feb;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    text-decoration: underline;
  }
`;

const ConvWrap = styled.div`
  .conv-meta {
    font-size: 12px;
    color: rgba(0, 0, 0, 0.5);
    margin-bottom: 10px;
  }
  .conv-warning {
    font-size: 12.5px;
    background: #fdf3e7;
    color: #9a6a2c;
    border-radius: 8px;
    padding: 8px 10px;
    margin-bottom: 12px;
  }
  .conv-empty {
    color: rgba(0, 0, 0, 0.45);
    padding: 16px 0;
  }
  .conv-thread {
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-height: 60vh;
    overflow-y: auto;
    padding-right: 4px;
  }
  .conv-row {
    display: flex;
  }
  .conv-row--user {
    justify-content: flex-end;
  }
  .conv-row--agent {
    justify-content: flex-start;
  }
  .conv-bubble {
    max-width: 82%;
    border-radius: 12px;
    padding: 10px 12px;
    font-size: 13px;
    line-height: 1.5;
  }
  .conv-bubble--user {
    background: #eef1f5;
    color: #1a1a1a;
    white-space: pre-wrap;
  }
  .conv-bubble--agent {
    background: #fff;
    border: 1px solid #e6eaef;
    /* Tokens attendus par ShyftieAnswer (hérités du Drawer en prod). */
    --accent: #00a651;
    --fg-1: #1a1a1a;
    --fg-2: #55606c;
    --fg-3: #7f8894;
    --border-1: #e6eaef;
    --grey-50: #f7f8fa;
    --grey-100: #eef1f5;
    --shy-green-dark: #00a651;
    --shy-green-light: #ecfff6;
  }
`;

export default styled(AppSuperAdminAiUsagePage)`
  .intro {
    padding: 0 20px 12px;
    color: rgba(0, 0, 0, 0.55);
  }
  .controls {
    padding: 0 20px 16px;
  }
  .ant-table-wrapper {
    padding: 0 20px 20px;
  }
`;
