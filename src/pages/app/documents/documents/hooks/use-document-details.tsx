import AppContext from '@/pages/app/context';
import { convertUtcToTimezoneDateAndTime } from '@/utils';
import { FilePdfFilled } from '@ant-design/icons';
import { Button } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { V4DocumentUserDocument } from '../types/documents.types';

export const useDocumentDetails = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment, users, inactiveUsers },
  } = useContext(AppContext);

  const [columns, setColumns] = useState<ColumnsType<V4DocumentUserDocument>>([]);

  const onDownloadUserDocument = (userDocument: V4DocumentUserDocument) => {
    window.open(userDocument.file, '_blank');
  };

  useEffect(() => {
    // prefer "Firstname Lastname" from the loaded users (like the
    // documents list); fall back to the backend full name (login).
    const displayName = (userDocument: V4DocumentUserDocument) => {
      const user = [...users, ...inactiveUsers].find((u) => u.recordId === userDocument.employee.recordId);
      const name = user ? `${user.firstname || ''} ${user.lastname || ''}`.trim() : '';
      return name || userDocument.employee.fullName;
    };

    setColumns([
      {
        title: t('general.name'),
        dataIndex: ['employee', 'fullName'],
        sorter: (a: V4DocumentUserDocument, b: V4DocumentUserDocument) => displayName(a).localeCompare(displayName(b)),
        render: (_, userDocument: V4DocumentUserDocument) => displayName(userDocument),
      },
      {
        title: t('general.sent-on'),
        dataIndex: 'sentAt',
        sorter: (a: V4DocumentUserDocument, b: V4DocumentUserDocument) =>
          new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime(),
        render: (date: string) => {
          return date ? convertUtcToTimezoneDateAndTime(date, activeDepartment) : '❌';
        },
      },
      {
        title: t('general.signed-on'),
        dataIndex: 'signedAt',
        sorter: (a: V4DocumentUserDocument, b: V4DocumentUserDocument) =>
          new Date(a.signedAt).getTime() - new Date(b.signedAt).getTime(),
        render: (date: string) => {
          return date ? convertUtcToTimezoneDateAndTime(date, activeDepartment) : '❌';
        },
      },
      {
        title: 'PDF',
        render: (_, userDocument: V4DocumentUserDocument) => {
          if (!(userDocument.pdfAvailable ?? Boolean(userDocument.sentAt))) return '❌';
          return (
            <Button type="ghost" onClick={() => onDownloadUserDocument(userDocument)}>
              <FilePdfFilled />
            </Button>
          );
        },
      },
    ]);
  }, [activeDepartment, t, users, inactiveUsers]);

  return {
    columns,
  };
};
