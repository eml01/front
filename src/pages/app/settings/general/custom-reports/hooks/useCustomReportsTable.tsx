import React, { useEffect, useState } from 'react';
import { Checkbox, Space } from 'antd';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';
import { IReportTemplate } from '@/types/report-template.model';

export const useCustomReportsTable = (
  className: string | undefined,
  onChangeActiveReport: (record: IReportTemplate) => void,
  onDuplicate: (record: IReportTemplate) => void,
  onDeleteReport: (record: IReportTemplate) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
        sorter: (a: any, b: any) => a.name?.localeCompare(b.name),
      },
      {
        title: t('GLOBAL.ACTIVE'),
        dataIndex: 'active',
        width: '10%',
        render: (text: string, record: IReportTemplate) => {
          return <Checkbox checked={record.active} disabled />;
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        width: '30%',
        render: (text: string, record: IReportTemplate) => (
          <Space size="middle" className={className}>
            <button className="green" onClick={() => onChangeActiveReport(record)}>
              {t('GLOBAL.EDIT')}
            </button>
            <button className="gray" onClick={() => onDuplicate(record)}>
              {t('GLOBAL.DUPLICATE')}
            </button>
            <button className="red" onClick={() => onDeleteReport(record)}>
              {t('GLOBAL.REMOVE')}
            </button>
          </Space>
        ),
      },
    ]);
  }, [className]);

  return { columns };
};
