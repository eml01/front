import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import Tag from '@/pages/app/components/Tag';
import colors from '@/styles/colors';
import { ICreditNote } from '@/types/invoice.model';
import { isCountry } from '@/utils';
import { DownloadOutlined } from '@ant-design/icons';
import { Button, Tooltip } from 'antd';
import moment from 'moment/moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const useCreditNotesTable = (isLoading: boolean) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { i18n, t } = useTranslation();
  const { activeDepartment } = useAppState();

  useEffect(() => {
    if (!activeDepartment) return;
    
    setColumns([
      {
        title: t('GLOBAL.CREDIT_NOTE'),
        dataIndex: 'id',
        sorter: (a: any, b: any) => a.id.localeCompare(b.id),
        render: (text: string, record: ICreditNote) => {
          return (
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {record.peppol !== undefined && isCountry(activeDepartment, ['BE']) && (
                <Tooltip title={record.peppol ? t('SETTINGS.BILLING.CREDIT_NOTES.PEPPOL_SENT_TOOLTIP') : t('SETTINGS.BILLING.CREDIT_NOTES.PEPPOL_ERROR_TOOLTIP')}>
                  <Icon
                    icon={record.peppol ? 'circle-check' : 'circle-xmark'}
                    style={{
                      color: record.peppol ? colors.green : colors.red,
                      fontSize: '14px',
                    }}
                  />
                </Tooltip>
              )}
              <span>{text}</span>
            </span>
          );
        },
      },
      {
        title: t('GLOBAL.DATE'),
        dataIndex: 'date',
        render: (text: string, record: ICreditNote) => {
          return <span>{moment(record.date).format('L')}</span>;
        },
      },
      {
        title: t('GLOBAL.TVAC_AMOUNT'),
        dataIndex: 'total',
        sorter: (a: ICreditNote, b: ICreditNote) => b.total - a.total,
        render: (text: string, record: ICreditNote) => {
          return (
            <span>
              {new Intl.NumberFormat(i18n.language, {
                style: 'currency',
                currency: activeDepartment?.currency || 'EUR',
              }).format(record.total / 100)}
            </span>
          );
        },
      },
      {
        title: t('GLOBAL.STATUS'),
        dataIndex: 'status',
        sorter: (a: any, b: any) => a.status.localeCompare(b.status),
        render: (text: string, record: ICreditNote) => {
          return (
            <Tag
              size="large"
              color={'white'}
              name={record.status.toUpperCase()}
              background={record.status === 'paid' ? colors.green : colors.red}
            />
          );
        },
      },
      {
        title: t('GLOBAL.DOCUMENT'),
        dataIndex: 'document',
        render: (text: string, record: ICreditNote) => {
          return (
            <Button
              loading={isLoading}
              icon={<DownloadOutlined />}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.open(record.credit_note_pdf, '_blank');
              }}
            >
              {t('GLOBAL.DOWNLOAD')}
            </Button>
          );
        },
      },
    ]);
  }, [isLoading, activeDepartment]);

  return { columns };
};
