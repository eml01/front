import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import { IUser } from '@/types/user.model';
import { BackTop, Modal, notification, Table } from 'antd';
import Axios from 'axios';
import moment from 'moment';
import 'moment-timezone';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { useWeeklyReportsColumns } from './hooks/use-weekly-reports-columns';
import { useDeleteWeeklyReports } from './hooks/use-delete-weekly-reports';
import { useSendWeeklyReport } from './hooks/use-send-weekly-report';
import { useAppState } from '@/hooks/use-app-state';
import { handleError } from '@/utils';

moment.tz.setDefault('Atlantic/Reykjavik');

export interface IWeeklyReport {
  id: string;
  week: number;
  start: number;
  end: number;
  pdf: string;
  createdAt: number;
  createdBy: IUser;
  sendingDate: number;
  sentBy: IUser;
  children: IWeeklyReport[];
}

interface Props {
  className?: string;
}

const AppHoursMessagesPage: React.FC<Props> = ({ className }) => {
  const { activeDepartment, activeSection: sectionId } = useAppState();
  const { reportId } = useParams<{ reportId: string }>();
  const { deleteWeeklyReports, isLoading: deleteLoading } = useDeleteWeeklyReports();
  const history = useHistory();
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const [weeklyReports, setWeeklyReports] = useState<IWeeklyReport[]>([]);
  const [loadingWeeklyReports, setLoadingWeeklyReports] = useState<boolean>(false);
  const [weeklyReportName, setWeeklyReportName] = useState<string>('');
  const [weeklyReportOperationCounter, setWeeklyReportOperationCounter] = useState<number>(0);

  const goToScheduleHandler = (timestamp: number) => {
    history.push(
      `/app/hours/manage/${
        activeDepartment?.scheduleParams?.default_schedule_view === 'ops'
          ? 'operational'
          : activeDepartment?.scheduleParams?.default_schedule_view
      }/${moment.unix(timestamp).format('YYYY-MM-DD')}`,
    );
  };

  const { sendWeeklyReport: sendReportHandler } = useSendWeeklyReport(
    () => {
      notification.open({
        message: t('PRINTING_SCHEDULES.MESSAGE_SEND_SUCCESS'),
        type: 'info',
      });
      setWeeklyReportOperationCounter((counter) => counter + 1);
    },
    (error) => handleError(error),
  );

  const onDelete = (reportIds: string[]) => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('GLOBAL.DELETION'),
      icon: null,
      content: t('WEEKLY_SCHEDULES.PDF_DELETE_CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      onOk: () => deleteWeeklyReports(reportIds),
      onCancel: () => {},
    });
  };

  const { columns } = useWeeklyReportsColumns(goToScheduleHandler, sendReportHandler, onDelete);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  useEffect(() => {
    if (activeDepartment && reportId) {
      let mounted = true;
      const weeklyReportName = activeDepartment?.weeklyReports?.find((weeklyReport) => weeklyReport?.id === reportId)
        ?.name;
      setWeeklyReportName(weeklyReportName || '');
      setLoadingWeeklyReports(true);
      setWeeklyReports([]);
      const cancelTokenSource = Axios.CancelToken.source();
      Axios.get(`${process.env.REACT_APP_API_URL}/v3/documents/weekly-reports`, {
        cancelToken: cancelTokenSource.token,
        params: {
          departmentId: activeDepartment?.id,
          sectionId,
          reportId,
        },
      })
        .then(({ data }) => {
          if (mounted) {
            setWeeklyReports(data);
            setLoadingWeeklyReports(false);
          }
        })
        .catch((error) => {
          if (!Axios.isCancel(error)) {
            console.error(error);
          }
          if (mounted) {
            setLoadingWeeklyReports(false);
          }
        });
      return () => {
        mounted = false;
        cancelTokenSource.cancel();
      };
    }
  }, [activeDepartment, sectionId, reportId, weeklyReportOperationCounter, deleteLoading]);

  const goToSchedule = (timestamp: number) => {
    history.push(
      `/app/hours/manage/${
        activeDepartment?.scheduleParams?.default_schedule_view == 'ops'
          ? 'operational'
          : activeDepartment?.scheduleParams?.default_schedule_view
      }/${moment.unix(timestamp).format('YYYY-MM-DD')}`,
    );
  };

  return (
    <ContainerView className={className}>
      <TableView>
        <BackTop visibilityHeight={20}>
          <i className="icon-up-big"></i>
        </BackTop>
        <header>
          <h2>{weeklyReportName}</h2>
        </header>
        <Table
          dataSource={weeklyReports}
          columns={columns}
          loading={loadingWeeklyReports}
          rowKey="id"
          onChange={(e) => {
            window.scrollTo(0, 0);
          }}
          pagination={{ position: ['bottomCenter'] }}
        />
      </TableView>
    </ContainerView>
  );
};

export default styled(AppHoursMessagesPage)`
  .column-actions {
    > button:nth-of-type(n + 2) {
      margin-left: 5px;
    }
  }
`;
