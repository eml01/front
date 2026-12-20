import AppContext from '@/pages/app/context';
import { convertUtcToTimezoneDateAndTime } from '@/utils';
import { useQuery } from '@tanstack/react-query';
import { ColumnsType } from 'antd/es/table/interface';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getDocuments, GetDocumentsParams } from '../api';
import DocumentActions from '../components/document-actions';
import DownloadUserDocument from '../components/download-user-document';
import { V4Document } from '../types/documents.types';

export const useDocuments = (params: GetDocumentsParams) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId, users, userCategories, skills, sections, activeDepartment, inactiveUsers },
  } = useContext(AppContext);

  const { data, isLoading: loading } = useQuery({
    queryKey: ['get-documents', activeDepartmentId, params],
    queryFn: () => getDocuments(params),
  });

  const [columns, setColumns] = useState<ColumnsType<V4Document>>([]);

  useEffect(() => {
    setColumns([
      {
        title: '#',
        dataIndex: 'id',
        sorter: (a: V4Document, b: V4Document) => a.id - b.id,
      },
      {
        title: t('general.title'),
        dataIndex: 'title',
        sorter: (a: V4Document, b: V4Document) => a.title.localeCompare(b.title),
      },
      {
        title: t('GLOBAL.RECIPIENTS'),
        dataIndex: 'recipients',
        render: (_, document) => {
          const recipients = document.recipients.reduce(
            (result: { recipients: string[] }, recipient) => {
              switch (recipient.type) {
                case 'users':
                  result.recipients = recipient.ids.map((id) => {
                    const user = [...users, ...inactiveUsers].find((user) => user.recordId === id);
                    if (!user) return '';
                    return `${user.firstname || ''} ${user.lastname || ''}`.trim() || user.displayName || '';
                  });
                  break;
                case 'status':
                  result.recipients = recipient.ids.map(
                    (id) => userCategories.find((status) => status.id === id)?.name || '',
                  );
                  break;
                case 'skills':
                  result.recipients = recipient.ids.map((id) => skills.find((status) => status.id === id)?.name || '');
                  break;
                case 'sections':
                  result.recipients = recipient.ids.map(
                    (id) => sections.find((section) => section.id === id)?.name || '',
                  );
                  break;
                default:
                  break;
              }
              return result;
            },
            { recipients: [] },
          );
          if (recipients.recipients.length == 0) {
            return t('GLOBAL.ALL');
          }
          return Object.values(recipients).flat().join(', ');
        },
      },
      {
        title: t('general.sent-on'),
        dataIndex: 'sentAt',
        align: 'center',
        sorter: (a: V4Document, b: V4Document) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime(),
        render: (date: string) => {
          return date ? convertUtcToTimezoneDateAndTime(date, activeDepartment) : '❌';
        },
      },
      {
        title: t('documents.documents.signature-required'),
        dataIndex: 'signatureRequired',
        align: 'center',
        sorter: (a: V4Document, b: V4Document) => Number(a.signatureRequired) - Number(b.signatureRequired),
        render: (signatureRequired: boolean) => {
          if (signatureRequired) return '✅';
          return '❌';
        },
      },
      {
        title: t('GLOBAL.EXPIRATION_DATE'),
        dataIndex: 'expiryDate',
        align: 'center',
        sorter: (a: V4Document, b: V4Document) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime(),
        render: (date: string) => {
          return date ? convertUtcToTimezoneDateAndTime(date, activeDepartment, 'L') : '❌';
        },
      },
      {
        title: t('general.created-on'),
        dataIndex: 'createdAt',
        align: 'center',
        sorter: (a: V4Document, b: V4Document) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        render: (date: string) => {
          return convertUtcToTimezoneDateAndTime(date, activeDepartment);
        },
      },
      {
        title: t('general.actions'),
        align: 'right',
        render: (_, document: V4Document) => {
          if (params.userRecordId) {
            return <DownloadUserDocument document={document} userRecordId={params.userRecordId} />;
          }
          return <DocumentActions document={document} />;
        },
      },
    ]);
  }, [params.userRecordId, users, userCategories, skills, sections, inactiveUsers, activeDepartment, t]);

  return {
    columns,
    loading,
    documents: data?.data || [],
    meta: data?.meta,
  };
};
