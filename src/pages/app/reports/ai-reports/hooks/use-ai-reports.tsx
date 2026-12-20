import { useAppState } from '@/hooks/use-app-state';
import TagStyled from '@/pages/app/dashboard/components/Tag';
import colors from '@/styles/colors';
import { AiReport } from '@/types/ai';
import { convertUtcToTimezoneDateAndTime } from '@/utils';
import { useQuery } from '@tanstack/react-query';
import { ColumnsType } from 'antd/es/table/interface';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { getAiReports } from '../api';
import NewTableActions from '../components/new-table-actions';

export const useAiReports = () => {
  const { t } = useTranslation();
  const { activeDepartment, activeDepartmentId, users, inactiveUsers } = useAppState();

  const { data, isLoading: loading } = useQuery({
    queryKey: ['get-ai-reports', activeDepartmentId],
    queryFn: () => getAiReports(),
  });

  const [columns, setColumns] = useState<ColumnsType<AiReport>>([]);

  useEffect(() => {
    setColumns([
      {
        title: t('AI_REPORTS.TABLE.COLUMNS.ID'),
        dataIndex: 'id',
        sorter: (a: AiReport, b: AiReport) => {
          // Try to handle string or number ids just in case
          const aId = typeof a.id === 'number' ? a.id : parseInt(a.id, 10);
          const bId = typeof b.id === 'number' ? b.id : parseInt(b.id, 10);
          return aId - bId;
        },
        sortDirections: ['descend', 'ascend'],
      },
      {
        title: t('AI_REPORTS.TABLE.COLUMNS.TITLE'),
        dataIndex: 'title',
      },
      {
        title: t('AI_REPORTS.TABLE.COLUMNS.TYPE'),
        dataIndex: 'recurring',
        filters: [
          { text: t('AI_REPORTS.CREATE_MODAL.RECURRING'), value: true },
          { text: t('AI_REPORTS.CREATE_MODAL.ONE_TIME'), value: false },
        ],
        onFilter: (value, record) => record.recurring === value,
        render: (recurring: boolean) => {
          if (recurring) {
            return <TagStyled color={colors.green} name={t('AI_REPORTS.CREATE_MODAL.RECURRING')} />;
          }
          return <TagStyled color={colors.red} name={t('AI_REPORTS.CREATE_MODAL.ONE_TIME')} />;
        },
      },
      {
        title: t('AI_REPORTS.TABLE.COLUMNS.CREATED_ON'),
        dataIndex: 'created_at',
        sorter: (a: AiReport, b: AiReport) => {
          // Compare as dates, ISO strings
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        },
        sortDirections: ['descend', 'ascend'],
        render: (date: string) => {
          return convertUtcToTimezoneDateAndTime(date, activeDepartment, 'L HH:mm');
        },
      },
      {
        title: t('AI_REPORTS.TABLE.COLUMNS.CREATED_BY'),
        dataIndex: 'created_by',
        render: (recordId: string) => {
          const user = [...users, ...inactiveUsers].find((user) => user.recordId === recordId);
          if (!user) return null;
          return user.displayName;
        },
      },
      {
        title: t('AI_REPORTS.TABLE.COLUMNS.ACTIONS'),
        align: 'right',
        render: (_, record: AiReport) => {
          if (record.pending) {
            return <GeneratingLabel>{t('AI_REPORTS.GENERATING')}</GeneratingLabel>;
          }
          return <NewTableActions report={record} />;
        },
      },
    ]);
  }, [t, activeDepartment, users, inactiveUsers]);

  return {
    columns,
    data,
    loading,
  };
};

const GeneratingLabel = styled.span`
  color: #667eea;
  font-weight: 600;
  font-size: 14px;
`;
