import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import { Button, message as Message, Popconfirm, Space, Tag, Tooltip } from 'antd';
import Icon from '@/components/icon/Icon';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { MessageSortBy, MessageSortDirection, V4Message } from '../types';
import { useDeleteMessage } from './use-delete-message';

export const useMessagesTable = (
  onActiveMessageChange: (activeMessage: V4Message) => void,
  sortBy: MessageSortBy = 'sent',
  sortDirection: MessageSortDirection = 'desc',
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();

  const { deleteMessage } = useDeleteMessage(
    () => {},
    (error) => {
      if (error?.status === 403) {
        Message.error(t('messages.no-permission'));
        return;
      }
      Message.error(t('messages.modal-delete.error'));
    },
  );

  const orderFor = (key: MessageSortBy) => (sortBy === key ? (sortDirection === 'asc' ? 'ascend' : 'descend') : null);

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.SENDING_DATE'),
        dataIndex: 'sendingDate',
        key: 'sent',
        sorter: true,
        sortOrder: orderFor('sent'),
        render: (text: string, message: V4Message) => {
          return moment(message.sendingDate).tz(activeDepartment?.timezone!).format('DD/MM/YYYY - HH:mm');
        },
      },
      {
        title: t('GLOBAL.MESSAGE'),
        dataIndex: 'subject',
      },
      {
        title: t('GLOBAL.RECIPIENTS'),
        dataIndex: 'recipients',
        render: (text: string, message: V4Message) => {
          return message?.recipients?.userCategories?.map((category) => category.name).join(', ');
        },
      },
      {
        title: t('GLOBAL.STATUS'),
        dataIndex: 'status',
        render: (text: string, message: V4Message) => {
          if (message?.status === 'SCHEDULED') {
            return <Tag color="blue">{t('GLOBAL.PLANNED')}</Tag>;
          }
          return <Tag color="green">{t('GLOBAL.SENT')}</Tag>;
        },
      },
      {
        title: t('GLOBAL.CREATED_BY'),
        dataIndex: 'createdBy',
        render: (text: string, message: V4Message) => {
          return message?.createdBy?.displayName;
        },
      },
      {
        dataIndex: 'actions',
        align: 'right',
        render: (text: string, message: V4Message) => (
          <Space>
            <Tooltip title={t('messages.see-message')}>
              <Button
                size="small"
                type="primary"
                style={{ padding: '5px 8px' }}
                onClick={() => onActiveMessageChange(message)}
              >
                <Icon icon="eye" />
              </Button>
            </Tooltip>
            {message?.status === 'SCHEDULED' && (
              <Popconfirm
                title={t('messages.modal-delete.content')}
                okText={t('GLOBAL.REMOVE')}
                cancelText={t('GLOBAL.CANCEL')}
                okButtonProps={{ danger: true }}
                placement="topRight"
                arrowPointAtCenter
                onConfirm={() => deleteMessage(message.id!)}
              >
                <Button size="small" type="primary" danger style={{ padding: '5px 8px' }}>
                  <Icon icon="trash-can" />
                </Button>
              </Popconfirm>
            )}
          </Space>
        ),
      },
    ]);
  }, [activeDepartment, sortBy, sortDirection]);

  return { columns };
};
