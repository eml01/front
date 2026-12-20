import React, { useMemo } from 'react';
import moment from 'moment';
import { Button, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import Actions from '../components/Actions';
import ButtonAddEmail from '../components/ButtonAddEmail';
import ButtonFormLink from '../components/ButtonFormLink';
import { V4PendingRegistration } from '../types';

type Params = {
  filter: string;
  onSetEmail: (registration: V4PendingRegistration) => void;
  onLinkToUser: (registration: V4PendingRegistration) => void;
  onShowAudits: (registration: V4PendingRegistration) => void;
};

export const useColumns = ({ filter, onSetEmail, onLinkToUser, onShowAudits }: Params) => {
  const { t } = useTranslation();
  const history = useHistory();

  const columns = useMemo(() => {
    const result: any[] = [
      {
        title: t('GLOBAL.USER'),
        dataIndex: 'name',
        render: (text: string, record: V4PendingRegistration) => {
          if (!record.record_id) {
            return record.name;
          }
          return (
            <Button
              type="link"
              onClick={() => history.push(`/app/team/collaborators/${record.record_id}/profile/profile-details`)}
            >
              {record.name}
            </Button>
          );
        },
      },
      {
        title: t('GLOBAL.EMAIL'),
        dataIndex: 'email',
        render: (text: string, record: V4PendingRegistration) => {
          if (record.can_edit_email) {
            return <ButtonAddEmail onClick={() => onSetEmail(record)} />;
          }
          if (record.needs_correct_email) {
            return <Tag color="orange">{t('pending-registrations.messages.missing-email')}</Tag>;
          }
          return record.email;
        },
      },
      {
        title: t('GLOBAL.CREATION_DATE'),
        dataIndex: 'created_at',
        render: (text: string, record: V4PendingRegistration) => {
          return moment.unix(record.created_at).format('DD-MM-YYYY HH:mm');
        },
      },
      {
        title: t('SELF_SERVICE.COLUMNS.LAST_SENDING_DATE'),
        dataIndex: 'last_sent_at',
        render: (text: string, record: V4PendingRegistration) => {
          return record.last_sent_at ? moment.unix(record.last_sent_at).format('DD-MM-YYYY HH:mm') : null;
        },
      },
    ];

    if (filter !== 'COMPLETED') {
      result.splice(2, 0, {
        title: t('SELF_SERVICE.COLUMNS.REGISTRATION_FORM'),
        dataIndex: 'hash',
        render: (text: string, record: V4PendingRegistration) => {
          return <ButtonFormLink href={`${window.location.origin}/self-service/${record.hash}`} />;
        },
      });
    }

    if (filter === 'COMPLETED') {
      result.push({
        title: t('pending-registrations.columns.completed-on'),
        dataIndex: 'completed_at',
        render: (text: string, record: V4PendingRegistration) => {
          return record.completed_at ? moment.unix(record.completed_at).format('DD-MM-YYYY HH:mm') : null;
        },
      });
    }

    if (filter === 'DELETED') {
      result.push({
        title: t('pending-registrations.columns.deleted-on'),
        dataIndex: 'deleted_at',
        render: (text: string, record: V4PendingRegistration) => {
          return record.deleted_at ? moment.unix(record.deleted_at).format('DD-MM-YYYY HH:mm') : null;
        },
      });
    }

    result.push({
      title: t('GLOBAL.ACTIONS'),
      dataIndex: 'actions',
      render: (text: string, record: V4PendingRegistration) => {
        return <Actions registration={record} onLinkToUser={onLinkToUser} onShowAudits={onShowAudits} />;
      },
    });

    return result;
  }, [t, filter, history, onSetEmail, onLinkToUser, onShowAudits]);

  return { columns };
};
