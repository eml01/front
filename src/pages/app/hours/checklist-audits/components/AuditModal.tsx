import React from 'react';
import { Avatar, Image, Modal, Tag, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import moment from 'moment';
import { useAppState } from '@/hooks/use-app-state';
import Icon from '@/components/icon/Icon';
import { ChecklistAudit, ChecklistResponse, ChecklistTemplateItem } from '../types';
import Dot, { DOT_COMPLETED, DOT_MISSING } from './Dot';

const { Text } = Typography;

const ITEM_TYPE_KEYS: Record<string, string> = {
  BOOLEAN: 'settings.checklists.true-false',
  YES_NO: 'settings.checklists.yes-no',
  NUMERIC: 'settings.checklists.number',
  PHOTO: 'settings.checklists.photo',
  TEXT: 'settings.checklists.text',
};

const formatAnswer = (type: string, answer: any): React.ReactNode => {
  if (answer === null || answer === undefined) return null;
  if (type === 'BOOLEAN' || type === 'YES_NO') return (
    <Icon
      icon={['fas', answer ? 'circle-check' : 'circle-xmark']}
      style={{ fontSize: 18, color: answer ? '#52c41a' : '#ff4d4f' }}
    />
  );
  if (type === 'PHOTO') return (
    <Image src={String(answer)} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 4 }} />
  );
  return <Text>{String(answer)}</Text>;
};

type AuditModalProps = {
  audit: ChecklistAudit | null;
  onClose: () => void;
}

const AuditModal: React.FC<AuditModalProps> = ({ audit, onClose }) => {
  const { users } = useAppState();
  const { t } = useTranslation();

  const responsesByItemId = new Map<string, ChecklistResponse>(
    audit?.responses.map((r) => [r.templateItemId, r]) ?? [],
  );

  // A checklist set on a shift nobody is assigned to has no person
  const recordId = audit?.instance.recordId ?? null;
  const user = recordId ? users.find((u) => u.recordId === recordId) : undefined;

  return (
    <Modal
      visible={!!audit}
      onCancel={onClose}
      footer={null}
      title={t('settings.checklists.audits.title')}
      width={600}
    >
      {audit && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Avatar src={user?.picture} style={{ backgroundColor: '#1890ff', flexShrink: 0 }}>
                {user?.initials ?? recordId?.slice(0, 2) ?? '?'}
              </Avatar>
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.3 }}>
                <Text strong>{user?.displayName ?? (recordId ? `#${recordId}` : t('SHYFTS_MARKET.NOT_ASSIGNED'))}</Text>
                {audit.template && (
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {audit.template.name}
                  </Text>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Text type="secondary">
                {audit.summary.completedItems}/{audit.summary.totalItems}
              </Text>
              <Tag color={audit.instance.status === 'completed' ? 'green' : audit.instance.status === 'in_progress' ? 'blue' : 'default'}>
                {t(`GLOBAL.${audit.instance.status.toUpperCase()}`)}
              </Tag>
            </div>
          </div>

          <div style={{ border: '1px solid #f0f0f0', borderRadius: 6 }}>
            {audit.instance.templateSnapshot.map((item: ChecklistTemplateItem, index, arr) => {
              const response = responsesByItemId.get(item.id);
              const isLast = index === arr.length - 1;
              const dotColor = response ? DOT_COMPLETED : DOT_MISSING;

              return (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 14px',
                    borderBottom: isLast ? 'none' : '1px solid #f0f0f0',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <Dot color={dotColor} />
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <Text style={{ minWidth: 0 }}>{item.label}</Text>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Text type="secondary" style={{ fontSize: 11 }}>
                          {ITEM_TYPE_KEYS[item.type] ? t(ITEM_TYPE_KEYS[item.type]) : item.type}
                        </Text>
                        <Text type="secondary" style={{ fontSize: 11 }}>
                          · {item.isRequired ? t('GLOBAL.REQUIRED') : 'Optional'}
                        </Text>
                      </div>
                    </div>
                  </div>
                  <div style={{ flexShrink: 0 }}>
                    {response && formatAnswer(item.type, response.answer)}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: 16, marginTop: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Dot color={DOT_COMPLETED} />
              <Text type="secondary" style={{ fontSize: 12 }}>Completed</Text>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Dot color={DOT_MISSING} />
              <Text type="secondary" style={{ fontSize: 12 }}>Not completed</Text>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
};

export default AuditModal;
