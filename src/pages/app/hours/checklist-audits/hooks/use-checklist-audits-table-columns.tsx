import { useAppState } from '@/hooks/use-app-state';
import SectionTag from '@/pages/app/components/Tag';
import { Avatar, Progress, Tag } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChecklistAudit } from '../types';

export const useChecklistAuditsTableColumns = (audits?: ChecklistAudit[]) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { users, sections } = useAppState();

  const hasSection = (audits ?? []).some((record) => !!record.context?.section);

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.USER'),
        render: (_: any, record: ChecklistAudit) => {
          // A checklist set on a shift nobody is assigned to has no person
          const { recordId } = record.instance;
          const user = recordId ? users.find((u) => u.recordId === recordId) : undefined;
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar src={user?.picture} style={{ backgroundColor: '#1890ff', flexShrink: 0 }}>
                {user?.initials ?? recordId?.slice(0, 2) ?? '?'}
              </Avatar>
              <span>{user?.displayName ?? (recordId ? `#${recordId}` : t('SHYFTS_MARKET.NOT_ASSIGNED'))}</span>
            </div>
          );
        },
      },
      {
        title: t('GLOBAL.SHIFT'),
        render: (_: any, record: ChecklistAudit) => {
          const { startAt, endAt } = record;
          if (!startAt) return '-';
          return `${moment(startAt).format('DD/MM/YYYY HH:mm')} - ${endAt ? moment(endAt).format('HH:mm') : '…'}`;
        },
      },
      ...(hasSection
        ? [
            {
              title: t('GLOBAL.SECTION'),
              render: (_: any, record: ChecklistAudit) => {
                const sectionData = record.context?.section;
                if (!sectionData) return '-';
                const section = sections.find((s) => String(s.id) === String(sectionData.id));
                return (
                  <SectionTag
                    background={section?.background}
                    color={section?.color}
                    name={section?.name ?? sectionData.name}
                  />
                );
              },
            },
          ]
        : []),
      {
        title: t('GLOBAL.TEMPLATE'),
        render: (_: any, record: ChecklistAudit) => record.template?.name ?? '-',
      },
      {
        title: t('GLOBAL.STATUS'),
        render: (_: any, record: ChecklistAudit) => (
          <Tag
            color={
              record.instance.status === 'completed'
                ? 'green'
                : record.instance.status === 'in_progress'
                ? 'blue'
                : 'default'
            }
          >
            {t(`GLOBAL.${record.instance.status.toUpperCase()}`)}
          </Tag>
        ),
      },
      {
        title: t('general.progress'),
        render: (_: any, record: ChecklistAudit) => {
          const { totalItems, completedItems } = record.summary;
          return (
            <Progress
              type="line"
              percent={totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0}
              format={() => `${completedItems}/${totalItems}`}
            />
          );
        },
      },
    ]);
  }, [users, sections, hasSection]);

  return columns;
};
