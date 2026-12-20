import colors from '@/styles/colors';
import { Pagination, Spin } from 'antd';
import moment from 'moment';
import React, { useState } from 'react';
import styled from 'styled-components';
import { IAccountingLog } from '../hooks/use-logs';

interface Props {
  logs: IAccountingLog[];
  loading: boolean;
  total?: number;
  currentPage?: number;
  onPageChange?: (page: number) => void;
}

const CATEGORIES = [
  { key: null, label: 'All' },
  { key: 'pricing', label: 'Pricing', color: '#00A651', emoji: '🚀' },
  { key: 'invoice', label: 'Invoices', color: '#2196F3', emoji: '📄' },
  { key: 'credit_note', label: 'Credit Notes', color: '#FF9800', emoji: '📋' },
  { key: 'notification', label: 'Notifications', color: '#607D8B', emoji: '🔔' },
  { key: 'account', label: 'Account', color: '#273140', emoji: '👤' },
  { key: 'feature', label: 'Features', color: '#8286F6', emoji: '📦' },
];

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

const getCategoryConfig = (category: string | null) => {
  const found = CATEGORIES.find((c) => c.key === category);
  return found || { color: '#999', emoji: '📝', label: 'Other' };
};

const getActionLabel = (action: string | null) => {
  if (!action) return null;
  return ACTION_LABELS[action] || action;
};

const getMetadataSummary = (log: IAccountingLog): string | null => {
  if (!log.metadata) return null;
  const m = log.metadata;

  if (m.title) return m.title;
  if (m.old_pack && m.new_pack) return `${m.old_pack} → ${m.new_pack}`;
  if (m.current_pack && m.target_pack) return `${m.current_pack} → ${m.target_pack}`;
  if (m.old_status && m.new_status) return `${m.old_status} → ${m.new_status}`;
  if (m.old_type && m.new_type) return `${m.old_type} → ${m.new_type}`;
  if (m.reminder_type) return m.reminder_type;
  if (m.pending_until) return `pending: ${m.pending_until}`;
  return null;
};

const LogsTimeline: React.FC<Props> = ({ logs, loading, total, currentPage, onPageChange }) => {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const filtered = activeCategory ? logs.filter((l) => l.category === activeCategory) : logs;

  if (loading) {
    return (
      <CenterWrap>
        <Spin size="large" />
      </CenterWrap>
    );
  }

  return (
    <Wrapper>
      <Filters>
        {CATEGORIES.map((cat) => (
          <FilterPill
            key={cat.key || 'all'}
            $active={activeCategory === cat.key}
            $color={cat.color || colors.green}
            onClick={() => setActiveCategory(cat.key)}
          >
            {cat.label}
          </FilterPill>
        ))}
      </Filters>
      <Timeline>
        {filtered.map((log) => {
          const config = getCategoryConfig(log.category);
          const label = getActionLabel(log.action);
          const meta = getMetadataSummary(log);
          const isStructured = !!log.action;

          return (
            <TimelineItem key={log.id}>
              <TimelineDot $color={config.color}>{config.emoji}</TimelineDot>
              <TimelineContent>
                <TimelineHeader>
                  {isStructured ? (
                    <ActionLabel>{label}</ActionLabel>
                  ) : (
                    <ActionLabel style={{ color: colors.grey }}>Log</ActionLabel>
                  )}
                  {log.entity_id && (
                    <EntityBadge>#{log.entity_id}</EntityBadge>
                  )}
                  <TimelineDate>{moment(log.created_at).fromNow()}</TimelineDate>
                </TimelineHeader>
                {meta && <MetaLine>{meta}</MetaLine>}
                {!isStructured && <Description>{log.description}</Description>}
                <ByLine>par {log.created_by}</ByLine>
              </TimelineContent>
            </TimelineItem>
          );
        })}
        {filtered.length === 0 && <EmptyState>No logs found</EmptyState>}
      </Timeline>
      {total != null && total > 10 && onPageChange && (
        <PaginationWrap>
          <Pagination
            current={currentPage || 1}
            total={total}
            pageSize={10}
            size="small"
            onChange={onPageChange}
            showSizeChanger={false}
          />
        </PaginationWrap>
      )}
    </Wrapper>
  );
};

export default LogsTimeline;

const CenterWrap = styled.div`
  display: flex;
  justify-content: center;
  padding: 40px;
`;

const Wrapper = styled.div`
  padding: 0;
`;

const Filters = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  flex-wrap: wrap;
`;

const FilterPill = styled.div<{ $active: boolean; $color: string }>`
  padding: 4px 14px;
  border-radius: 16px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  background: ${(p) => (p.$active ? p.$color : '#f0f0f0')};
  color: ${(p) => (p.$active ? '#fff' : colors.blue)};
  border: 1px solid ${(p) => (p.$active ? p.$color : '#e0e0e0')};

  &:hover {
    opacity: 0.85;
  }
`;

const Timeline = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0;
`;

const TimelineItem = styled.div`
  display: flex;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #f5f5f5;

  &:last-child {
    border-bottom: none;
  }
`;

const TimelineDot = styled.div<{ $color: string }>`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${(p) => p.$color}15;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
  margin-top: 2px;
`;

const TimelineContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const TimelineHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const ActionLabel = styled.span`
  font-weight: 600;
  font-size: 13px;
  color: ${colors.blue};
`;

const EntityBadge = styled.span`
  font-size: 11px;
  font-weight: 500;
  padding: 1px 6px;
  border-radius: 4px;
  background: ${colors.blueLight};
  color: ${colors.blue};
`;

const TimelineDate = styled.span`
  font-size: 12px;
  color: ${colors.grey};
  margin-left: auto;
`;

const MetaLine = styled.div`
  font-size: 12px;
  color: ${colors.blue};
  margin-top: 2px;
  font-weight: 500;
`;

const Description = styled.div`
  font-size: 12px;
  color: ${colors.grey};
  margin-top: 2px;
  line-height: 1.4;
`;

const ByLine = styled.div`
  font-size: 11px;
  color: ${colors.grey};
  margin-top: 4px;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px;
  color: ${colors.grey};
  font-size: 14px;
`;

const PaginationWrap = styled.div`
  display: flex;
  justify-content: center;
  padding: 16px 0 4px;
  border-top: 1px solid #f0f0f0;
`;
