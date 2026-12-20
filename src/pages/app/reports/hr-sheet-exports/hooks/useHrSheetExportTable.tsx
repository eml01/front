import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import colors from '@/styles/colors';
import Icon from '@/components/icon/Icon';
import Actions from '../components/Actions';
import { Space, Tooltip } from 'antd';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { convertUtcToTimezoneDateAndTime } from '@/utils';
import { HrSheetExport, V4HrSheetExportsResponse } from '../types';

export const useHrSheetExportTable = (
  hrSheetData: V4HrSheetExportsResponse | null,
  onDownload: (file: any, record: HrSheetExport) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();

  useEffect(() => {
    if (!hrSheetData) {
      return;
    }

    setColumns([
      {
        title: t('GLOBAL.PERIOD'),
        dataIndex: 'period',
      },
      {
        title: t('GLOBAL.DATE'),
        dataIndex: 'date',
        render: (text: string, record: HrSheetExport) => {
          const period = record.period;
          return period ? <span>{moment(`${period}01`).format('MMMM YYYY')}</span> : null;
        },
      },
      {
        title: t('GLOBAL.CREATION'),
        dataIndex: 'creation',
        sorter: (a: HrSheetExport, b: HrSheetExport) => moment(a.createdAt).unix() - moment(b.createdAt).unix(),
        render: (text: string, record: HrSheetExport) => {
          const createdAt = record.createdAt;
          return createdAt ? <span>{convertUtcToTimezoneDateAndTime(createdAt, activeDepartment)}</span> : null;
        },
      },
      {
        title: t('general.exported'),
        dataIndex: 'latestExport',
        render: (latestExport: any, record: HrSheetExport) => {
          if (!latestExport) {
            return null;
          }

          if (latestExport.successful === true) {
            return (
              <Tooltip title={convertUtcToTimezoneDateAndTime(latestExport?.exportedAt, activeDepartment)}>
                <Icon icon={['fas', 'square-check']} size={'xl'} color={colors.green} />
              </Tooltip>
            );
          }

          if (latestExport.successful === false) {
            return (
              <Tooltip title={convertUtcToTimezoneDateAndTime(latestExport?.exportedAt, activeDepartment)}>
                <Icon icon={['fas', 'square-xmark']} size={'xl'} color={colors.red} />
              </Tooltip>
            );
          }

          if (latestExport.sentAt && latestExport.exportedAt === null) {
            if (moment(latestExport.sentAt).isBefore(moment().subtract(2, 'weeks'))) {
              return null;
            }

            return (
              <Tooltip title={convertUtcToTimezoneDateAndTime(latestExport?.sentAt, activeDepartment)}>
                <Icon icon={['fas', 'spinner']} spin />
              </Tooltip>
            );
          }
        },
      },
      {
        title: t('GLOBAL.CREATED_BY'),
        dataIndex: 'createdBy',
        sorter: (a: HrSheetExport, b: HrSheetExport) =>
          (a.createdBy?.displayName || '').localeCompare(b.createdBy?.displayName || ''),
        render: (text: string, record: HrSheetExport) => {
          const { createdBy } = record;
          return createdBy ? (
            <Link to={`/app/team/collaborators/${createdBy.recordId}`} className="green">
              {createdBy.displayName}
            </Link>
          ) : null;
        },
      },
      {
        title: t('GLOBAL.DOWNLOADING'),
        dataIndex: 'download',
        render: (text: string, record: HrSheetExport) => {
          return (
            <Space size="middle">
              {record.files?.map((file, index) => (
                <button
                  style={{ color: colors.green }}
                  key={`export_${record.id}_file_${index}`}
                  onClick={() => onDownload(file, record)}
                >
                  {file.name}
                </button>
              ))}
            </Space>
          );
        },
      },
      {
        title: t('GLOBAL.DETAIL'),
        dataIndex: 'detail',
        render: (text: string, record: HrSheetExport) => {
          return <Actions record={record} data={hrSheetData} />;
        },
      },
    ]);
  }, [hrSheetData]);

  return { columns };
};
