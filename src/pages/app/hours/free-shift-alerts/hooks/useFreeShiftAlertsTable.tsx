import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { IMessage } from '@/types/message.model';
import { useAppState } from '@/hooks/use-app-state';

export const useFreeShiftAlertsTable = (onChangeActiveMessage: (message: IMessage) => void) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();

  useEffect(() => {
    setColumns([
      {
        dataIndex: 'sendingDate',
        title: t('GLOBAL.SENDING_DATE'),
        sorter: (a: IMessage, b: IMessage) => a.sendingDate! - b.sendingDate!,
        render: (text: string, message: IMessage) => {
          return moment.unix(message.sendingDate!).local().format('L');
        },
      },
      {
        dataIndex: 'sendingHour',
        title: t('GLOBAL.HOUR'),
        render: (text: string, message: IMessage) => {
          return moment.unix(message.sendingDate!).tz(activeDepartment?.timezone!).format('HH:mm');
        },
      },
      {
        dataIndex: 'subject',
        title: t('GLOBAL.MESSAGE'),
        render: (text: string, message: IMessage) => {
          return (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontWeight: 'bold', fontSize: 12 }}>{message.subject}</span>
              <span>{message.message}</span>
            </div>
          );
        },
      },
      {
        dataIndex: 'recipients',
        title: t('GLOBAL.RECIPIENTS'),
        render: (text: string, message: IMessage) => {
          return message?.recipients?.userCategories?.map((category) => category.name).join(', ');
        },
      },
      {
        dataIndex: 'status',
        title: t('GLOBAL.STATUS'),
        render: (text: string, message: IMessage) => {
          return t(`GLOBAL.${message?.status}`);
        },
      },
      {
        dataIndex: 'createdBy',
        title: t('GLOBAL.CREATED_BY'),
        sorter: (a: IMessage, b: IMessage) =>
          (a?.createdBy?.displayName || '').localeCompare(b?.createdBy?.displayName || ''),
        render: (text: string, message: IMessage) => {
          return message?.createdBy?.displayName;
        },
      },
      {
        dataIndex: 'createdAt',
        title: t('GLOBAL.DATE'),
        sorter: (a: IMessage, b: IMessage) => a.createdAt! - b.createdAt!,
        render: (text: string, message: IMessage) => {
          return moment.unix(message.createdAt!).format('L');
        },
      },
      {
        dataIndex: 'actions',
        render: (text: string, message: IMessage) => {
          return message?.status === 'SCHEDULED' ? (
            <Button size="small" type="primary" danger onClick={() => onChangeActiveMessage(message)}>
              {t('GLOBAL.CANCEL')}
            </Button>
          ) : (
            <Button size="small" type="primary" onClick={() => onChangeActiveMessage(message)}>
              {t('FREE_SHIFT_NOTIFICATIONS.SEE_ALERT')}
            </Button>
          );
        },
      },
    ]);
  }, [activeDepartment]);

  return { columns };
};
