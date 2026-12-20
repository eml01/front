import TableView from '@/layouts/TableView';
import { Modal, Table } from 'antd';
import React, { FC, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Header from './components/Header';
import DrawerWeeklySchedule from './components/WeeklySchedule';
import { useDeleteWeeklySchedule, useGetWeeklySchedules, usePdfSchedulesTable } from './hooks';
import { WeeklySchedulesResponse } from './types';

type ManageWeeklySchedulesProps = {
  className?: string;
};

const ManageWeeklySchedules: FC<ManageWeeklySchedulesProps> = ({ className }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [currentPage, setCurrentPage] = useState(1);
  const { data, loading } = useGetWeeklySchedules(currentPage);
  const { deleteWeeklySchedule } = useDeleteWeeklySchedule();
  const [activeWeeklySchedule, setActiveWeeklySchedule] = useState<WeeklySchedulesResponse | null>(null);

  const { columns } = usePdfSchedulesTable(
    (schedule) => setActiveWeeklySchedule(schedule),
    (weeklyScheduleId: string) => {
      Modal.confirm({
        className: 'modal-danger',
        title: t('GLOBAL.DELETION'),
        icon: null,
        content: t('WEEKLY_SCHEDULES.MODAL_DELETE.CONTENT'),
        okText: t('GLOBAL.REMOVE'),
        okType: 'danger',
        onOk: () => deleteWeeklySchedule(weeklyScheduleId),
      });
    },
  );

  return (
    <React.Fragment>
      <h2>{t('SETTINGS.SCHEDULES.PDF_SCHEDULES.TITLE')}</h2>
      <div className={className}>
        <TableView>
          <Header
            disabled={false}
            onSearchChange={() => {}}
            onCreate={() => setActiveWeeklySchedule({} as WeeklySchedulesResponse)}
          />
          <Table
            loading={loading}
            dataSource={data?.data || []}
            columns={columns}
            rowKey="id"
            pagination={{
              current: data?.meta.current_page || 1,
              pageSize: data?.meta.per_page || 15,
              total: data?.meta.total || 0,
              showSizeChanger: false,
              onChange: (page) => setCurrentPage(page),
            }}
          />
        </TableView>
        <DrawerWeeklySchedule
          weeklySchedule={activeWeeklySchedule}
          visible={!!activeWeeklySchedule}
          onClose={() => setActiveWeeklySchedule(null)}
        />
      </div>
    </React.Fragment>
  );
};

const ManageWeeklySchedulesStyled = styled(ManageWeeklySchedules)`
  background-color: white;
  padding: 25px;
  border-radius: 10px;
  margin-top: 25px;
`;

export default ManageWeeklySchedulesStyled;
