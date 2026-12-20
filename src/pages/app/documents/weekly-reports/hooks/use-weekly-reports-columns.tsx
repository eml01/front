import { IWeeklyReport } from '@/pages/app/documents/weekly-reports';
import { Spin } from 'antd';
import { ColumnsType } from 'antd/es/table';
import moment from 'moment';
import 'moment-timezone';
import React from 'react';
import { useTranslation } from 'react-i18next';
import TableRowActions from '../TableRowActions';

export const useWeeklyReportsColumns = (
  goToScheduleHandler: (timestamp: number) => void,
  sendReportHandler: (id: string) => Promise<void>,
  onDelete: (ids: string[]) => void,
) => {
  const { t } = useTranslation();

  const columns: ColumnsType<IWeeklyReport> = [
    {
      title: t('GLOBAL.WEEK'),
      dataIndex: 'week',
      sorter: (a: IWeeklyReport, b: IWeeklyReport) => a.week - b.week,
    },
    {
      title: t('GLOBAL.PERIOD'),
      sorter: (a: IWeeklyReport, b: IWeeklyReport) => a.start - b.start,
      render: (text: string, report: IWeeklyReport) => {
        return `${moment.unix(report.start!).local().format('L')} - ${moment.unix(report.end!).local().format('L')}`;
      },
    },
    {
      title: `PDF`,
      render: (text: string, report: IWeeklyReport) => {
        if (report.pdf) {
          return (
            <a href={report.pdf} target="_blank" rel="noreferrer">
              <i className="icon-doc-text-inv" />
            </a>
          );
        } else {
          return <Spin size="small" spinning={true} />;
        }
      },
    },
    {
      title: t('GLOBAL.CREATION'),
      dataIndex: 'createdAt',
      sorter: (a: IWeeklyReport, b: IWeeklyReport) => a.createdAt - b.createdAt,
      render: (text: string, report: IWeeklyReport) => {
        return `${moment.unix(report.createdAt!).format('L HH:mm')}`;
      },
    },
    {
      title: t('GLOBAL.CREATED_BY'),
      dataIndex: ['createdBy', 'displayName'],
      sorter: (a: IWeeklyReport, b: IWeeklyReport) =>
        a.createdBy?.displayName.localeCompare(b.createdBy?.displayName || '') || 0,
      render: (text: string, report: IWeeklyReport) => {
        return report?.createdBy?.displayName;
      },
    },
    {
      title: t('GLOBAL.SENDING_DATE'),
      dataIndex: 'sendingDate',
      sorter: (a: IWeeklyReport, b: IWeeklyReport) => (a.sendingDate || 0) - (b.sendingDate || 0),
      render: (text: string, report: IWeeklyReport) => {
        if (report.sendingDate) {
          return `${moment.unix(report.sendingDate).format('L HH:mm')}`;
        }
      },
    },
    {
      title: t('GLOBAL.SENT_BY'),
      dataIndex: ['sentBy', 'displayName'],
      sorter: (a: IWeeklyReport, b: IWeeklyReport) =>
        a.sentBy?.displayName.localeCompare(b.sentBy?.displayName || '') || 0,
      render: (text: string, report: IWeeklyReport) => {
        return report?.sentBy?.displayName;
      },
    },
    {
      title: t('general.actions'),
      render: (text: string, report: IWeeklyReport) => {
        if (report.pdf) {
          return (
            <TableRowActions
              weeklyReport={report}
              handleSchedule={goToScheduleHandler}
              handleSend={sendReportHandler}
              onDelete={onDelete}
            />
          );
        }
      },
    },
  ];

  return {
    columns,
  };
};
