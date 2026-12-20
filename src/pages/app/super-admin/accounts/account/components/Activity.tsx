import colors from '@/styles/colors';
import { Pagination, Spin } from 'antd';
import Axios from 'axios';
import moment from 'moment';
import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';

interface ILog {
  id: string;
  created_by: string;
  description: string;
  action: string | null;
  category: string | null;
  entity_type: string | null;
  entity_id: number | null;
  metadata: Record<string, any> | null;
  created_at: string;
}

const CATEGORY_CONFIG: Record<string, { color: string; emoji: string }> = {
  pricing: { color: '#00A651', emoji: '📦' },
  invoice: { color: '#2196F3', emoji: '📄' },
  credit_note: { color: '#FF9800', emoji: '📋' },
  notification: { color: '#607D8B', emoji: '🔔' },
  account: { color: '#273140', emoji: '👤' },
  feature: { color: '#8286F6', emoji: '🚀' },
};

const ACTION_LABELS: Record<string, string> = {
  'pricing.self_upgrade': 'Self-service upgrade',
  'pricing.self_downgrade': 'Self-service downgrade',
  'pricing.admin_switch': 'Admin pricing switch',
  'pricing.admin_submit': 'Admin pricing submit',
  'pricing.pending_updated': 'Pending date updated',
  'invoice.created': 'Invoice created',
  'invoice.updated': 'Invoice updated',
  'invoice.status_changed': 'Invoice status changed',
  'invoice.sent': 'Invoice sent',
  'invoice.batch_sent': 'Invoice sent (batch)',
  'invoice.payment_registered': 'Payment registered',
  'credit_note.created': 'Credit note created',
  'credit_note.updated': 'Credit note updated',
  'credit_note.sent': 'Credit note sent',
  'credit_note.refund_initiated': 'Refund initiated',
  'credit_note.payment_registered': 'CN payment registered',
  'notification.payment_reminder': 'Payment reminder',
  'notification.formal_notice': 'Formal notice',
  'notification.double_payment': 'Double payment email',
  'notification.add_payment_method': 'Add payment method',
  'notification.update_payment_method': 'Update payment method',
  'account.type_changed': 'Account type changed',
  'feature.installed': 'Feature installed',
  'feature.uninstalled': 'Feature uninstalled',
};

const Activity: React.FC<{ className?: string }> = ({ className }) => {
  const { accountId } = useParams() as any;
  const [logs, setLogs] = useState<ILog[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const fetchLogs = (p: number) => {
    if (!accountId || accountId === 'new') return;
    setLoading(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/accounts/${accountId}/logs`, {
      params: { page: p },
    })
      .then(({ data }) => {
        setLogs(data.logs || []);
        setTotal(data.total || 0);
        setPage(p);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const getConfig = (category: string | null) => CATEGORY_CONFIG[category || ''] || { color: '#999', emoji: '📝' };

  const getMeta = (log: ILog): string | null => {
    const m = log.metadata;
    if (!m) return null;
    if (m.title) return m.title;
    if (m.old_pack && m.new_pack) return `${m.old_pack} → ${m.new_pack}`;
    if (m.current_pack && m.target_pack) return `${m.current_pack} → ${m.target_pack}`;
    if (m.old_status && m.new_status) return `${m.old_status} → ${m.new_status}`;
    if (m.old_type && m.new_type) return `${m.old_type} → ${m.new_type}`;
    return null;
  };

  const [opened, setOpened] = useState(false);

  if (!accountId || accountId === 'new') return null;

  return (
    <div className={`${className} card-shadow`}>
      <button
        className="title"
        type="button"
        onClick={() => {
          setOpened(!opened);
          if (!opened && logs.length === 0) fetchLogs(1);
        }}
        style={{ marginBottom: opened ? 15 : 0 }}
      >
        <h3>Accounting logs</h3>
        <span className="icon">{opened ? <i className="icon-angle-up" /> : <i className="icon-angle-down" />}</span>
      </button>
      {opened &&
        (loading && logs.length === 0 ? (
          <Center>
            <Spin />
          </Center>
        ) : (
          <>
            <List>
              {logs.map((log) => {
                const config = getConfig(log.category);
                const label = log.action ? ACTION_LABELS[log.action] || log.action : null;
                const meta = getMeta(log);

                return (
                  <Item key={log.id}>
                    <Dot $color={config.color}>{config.emoji}</Dot>
                    <Content>
                      <Row>
                        {label ? <Label>{label}</Label> : <Label style={{ color: colors.grey }}>Log</Label>}
                        {log.entity_id && <Badge>#{log.entity_id}</Badge>}
                        <Date>{moment(log.created_at).fromNow()}</Date>
                      </Row>
                      {meta && <Meta>{meta}</Meta>}
                      {!label && <Desc>{log.description}</Desc>}
                      <By>{log.created_by}</By>
                    </Content>
                  </Item>
                );
              })}
              {logs.length === 0 && !loading && <Empty>No activity</Empty>}
            </List>
            {total > 10 && (
              <PagWrap>
                <Pagination
                  current={page}
                  total={total}
                  pageSize={10}
                  size="small"
                  onChange={fetchLogs}
                  showSizeChanger={false}
                />
              </PagWrap>
            )}
          </>
        ))}
    </div>
  );
};

export default styled(Activity)`
  .title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
  }
`;

const Center = styled.div`
  text-align: center;
  padding: 20px;
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
`;

const Item = styled.div`
  display: flex;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid #f5f5f5;
  &:last-child {
    border-bottom: none;
  }
`;

const Dot = styled.div<{ $color: string }>`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: ${(p) => p.$color}15;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  flex-shrink: 0;
  margin-top: 2px;
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
`;

const Label = styled.span`
  font-weight: 600;
  font-size: 12px;
  color: ${colors.blue};
`;

const Badge = styled.span`
  font-size: 10px;
  font-weight: 500;
  padding: 0 5px;
  border-radius: 3px;
  background: ${colors.blueLight};
  color: ${colors.blue};
`;

const Date = styled.span`
  font-size: 11px;
  color: ${colors.grey};
  margin-left: auto;
`;

const Meta = styled.div`
  font-size: 11px;
  color: ${colors.blue};
  font-weight: 500;
`;

const Desc = styled.div`
  font-size: 11px;
  color: ${colors.grey};
  line-height: 1.3;
`;

const By = styled.div`
  font-size: 10px;
  color: ${colors.grey};
  margin-top: 2px;
`;

const Empty = styled.div`
  text-align: center;
  padding: 20px;
  color: ${colors.grey};
  font-size: 13px;
`;

const PagWrap = styled.div`
  display: flex;
  justify-content: center;
  padding: 10px 0 0;
  border-top: 1px solid #f0f0f0;
`;
