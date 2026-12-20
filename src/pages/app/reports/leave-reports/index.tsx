import { useAppState } from '@/hooks/use-app-state';
import { useWindowSize } from '@/hooks/use-window-size';
import TableView from '@/layouts/TableView';
import { useLeavesTable } from '@/pages/app/team/collaborators/collaborator/overview/dashboard/hooks';
import colors from '@/styles/colors';
import { IUser } from '@/types/user.model';
import { BackTop, Modal, Table, message } from 'antd';
import { default as axios } from 'axios';
import moment, { Moment } from 'moment';
import 'moment-timezone';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import Header from './components/Header';
import { useGetAllAbsenceStats, useLeaveReportsTable } from './hooks';
moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
}

const AppReportsLeaveReports: React.FC<Props> = ({ className }) => {
  const { activeDepartmentId } = useAppState();
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const [rangePickerValues, setRangePickerValues] = useState<[Moment, Moment]>([
    moment().startOf('year'),
    moment().endOf('year'),
  ]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [modalDayoffDetailsVisible, setModalDayoffDetailsVisible] = useState(false);
  const [dayoffDetails, setDayoffDetails] = useState<IDayoffDetails[]>([]);

  const { activeDepartment } = useAppState();
  const { windowSize } = useWindowSize();
  const history = useHistory();

  const { allAbsenceStats, isLoading } = useGetAllAbsenceStats(
    rangePickerValues?.[0] ? rangePickerValues[0].clone().startOf('day').unix() : null,
    rangePickerValues?.[1] ? rangePickerValues[1].clone().endOf('day').unix() : null,
  );

  const getHrFieldFromDayoffType = (dayoffType: string): string | null => {
    if (
      dayoffType.includes('CP_LEGAL') ||
      dayoffType === 'BE_CP_LEGAL' ||
      dayoffType === 'FR_CP_LEGAL' ||
      dayoffType === 'ALL_CP_LEGAL'
    ) {
      return 'legal_leaves';
    }
    if (
      dayoffType.includes('EXTRA_LEGAL') ||
      dayoffType === 'BE_EXTRA_LEGAL' ||
      dayoffType === 'FR_EXTRA_LEGAL' ||
      dayoffType === 'ALL_EXTRA_LEGAL'
    ) {
      return 'extra_legal_days_off';
    }
    if (dayoffType.includes('RTT') || dayoffType === 'BE_RTT' || dayoffType === 'FR_RTT' || dayoffType === 'ALL_RTT') {
      return 'rtt';
    }
    return null;
  };

  const onCellClick = (recordId: number, columnKey: string) => {
    const start = rangePickerValues?.[0]?.clone().startOf('day').unix();
    const end = rangePickerValues?.[1]?.clone().endOf('day').unix();
    const params = {
      departmentId: activeDepartmentId,
      ...(start != null && end != null ? { start, end } : {}),
    };

    if (columnKey.startsWith('counter_')) {
      const code = columnKey.substring(8);
      const hrField = getHrFieldFromDayoffType(code);
      if (!hrField) {
        return;
      }

      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/users/${recordId}/absences/hr-detail`, {
          params: { ...params, hrField },
        })
        .then(({ data }: { data: IDayoffDetails[] }) => {
          setDayoffDetails(data);
          setModalDayoffDetailsVisible(true);
        })
        .catch((err) => {
          setModalDayoffDetailsVisible(false);
          console.log(err);
        });
    } else if (columnKey.startsWith('dayoff_')) {
      const dayoffCode = columnKey.substring(7);
      const dayoff = allAbsenceStats?.types?.dayoffs?.find((d) => d.code === dayoffCode);
      if (!dayoff) {
        return;
      }

      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/users/${recordId}/absences/detail`, {
          params: { ...params, absenceId: dayoff.id },
        })
        .then(({ data }: { data: IDayoffDetails[] }) => {
          setDayoffDetails(data);
          setModalDayoffDetailsVisible(true);
        })
        .catch((err) => {
          setModalDayoffDetailsVisible(false);
          console.log(err);
        });
    }
  };

  const { columns, exportColumns } = useLeaveReportsTable(allAbsenceStats, onCellClick);

  useEffect(() => {
    if (!allAbsenceStats || !allAbsenceStats.users) {
      setFilteredUsers([]);
      return;
    }

    setFilteredUsers(
      allAbsenceStats.users.filter((user) => {
        if (selectedUsers.length) {
          if (selectedUsers.includes(String(user.record_id))) {
            return true;
          } else {
            return false;
          }
        }
        if (selectedCategories.length) {
          if (selectedCategories.includes(user.user_type || '')) {
            return true;
          } else {
            return false;
          }
        }
        return true;
      }),
    );
  }, [selectedCategories, selectedUsers, allAbsenceStats]);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  const onDownload = () => {
    const [start, end] = rangePickerValues;
    setIsDownloading(true);
    axios({
      method: 'POST',
      url: `${process.env.REACT_APP_API_URL}/v3/reports/leaves/export`,
      responseType: 'blob',
      params: {
        departmentId: activeDepartmentId,
        start: start.unix(),
        end: end.unix(),
      },
      data: {
        base: allAbsenceStats?.base,
        columns: exportColumns,
        users: filteredUsers.map((user) => {
          const officialAbsences = allAbsenceStats?.types?.official_absences ?? [];
          const countersTotal = officialAbsences.reduce((sum, a) => sum + (Number(user.counters?.[a.code]) || 0), 0);
          return {
            ...user,
            displayName: `${user.firstname} ${user.lastname}`,
            counters_total: countersTotal,
          };
        }),
      },
    })
      .then((response) => {
        const blob = new Blob([response.data], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = window.URL.createObjectURL(blob);
        const contentDisposition = response.headers['content-disposition'];
        const fileNameMatch = contentDisposition?.match(/filename\*?=(?:UTF-8'')?["']?([^"'\s;]+)["']?/i);
        const fileName =
          fileNameMatch?.[1] ?? `leave-report-${start.format('YYYY-MM-DD')}-${end.format('YYYY-MM-DD')}.xlsx`;
        const a = document.createElement('a');
        a.href = url;
        a.download = decodeURIComponent(fileName);
        a.click();
        window.URL.revokeObjectURL(url);
        setIsDownloading(false);
      })
      .catch((error) => {
        console.error(error);
        message.error(t('GLOBAL.MESSAGE_DOWNLOAD_ERROR'));
        setIsDownloading(false);
      });
  };

  const onShiftClick = (detail: IDayoffDetails) => {
    history.push(
      `/app/hours/manage/${
        activeDepartment?.scheduleParams?.default_schedule_view == 'ops'
          ? 'operational'
          : activeDepartment?.scheduleParams?.default_schedule_view
      }/${detail.startdate.slice(0, 10)}`,
    );
  };

  const { columns: modalColumns } = useLeavesTable(onShiftClick);

  return (
    <TableView className={className}>
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big"></i>
      </BackTop>
      <Header
        rangePickerValues={rangePickerValues}
        setRangePickerValues={setRangePickerValues}
        selectUsers={selectedUsers}
        setSelectedUsers={setSelectedUsers}
        selectedCategories={selectedCategories}
        setSelectedCategories={setSelectedCategories}
        isDownloading={isDownloading}
        onDownload={onDownload}
      />
      <Table
        loading={isLoading}
        dataSource={filteredUsers}
        columns={columns}
        rowKey={(user) => user.record_id}
        pagination={false}
        style={{ marginTop: 15, overflow: 'visible' }}
        scroll={{ x: 'max-content', y: 'calc(100vh - 280px - var(--v4-banner, 0px))' }}
      />
      <ModalDayoffDetails
        data={dayoffDetails}
        visible={modalDayoffDetailsVisible}
        setVisible={setModalDayoffDetailsVisible}
        columns={modalColumns}
        windowSize={windowSize}
      />
    </TableView>
  );
};

export default styled(AppReportsLeaveReports)`
  .border-left-thin {
    border-left: 1px solid #000;
  }

  .border-left-thin-light {
    border-left: 1px solid #ccc;
  }

  .border-left-bold {
    border-left: 5px solid #000;
  }

  .border-right-thin {
    border-right: 1px solid #000;
  }

  .border-right-thin-light {
    border-right: 1px solid #ccc;
  }

  .border-right-green {
    border-right: 2px solid ${colors.green};
  }

  /* Separator in header row 1 between Base and Compteurs */
  .ant-table-thead > tr:first-child > th:nth-child(1) {
    border-right: 2px solid ${colors.green};
  }

  .one-line-text {
    white-space: nowrap; /* Prevents text from wrapping */
    text-overflow: ellipsis; /* Adds an ellipsis (...) to the end of the overflowing text */
  }

  .column-title-two-lines {
    display: block;
    text-align: left;
    line-height: 1.2;
    white-space: pre-line; /* we insert exactly one \n => 2 lines max */
    word-break: keep-all; /* don't split words */
    overflow-wrap: normal;
    hyphens: none;
    text-align: center;
    font-size: 12px;
    /* bottom-align multi-line header content */
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-content: flex-end;
  }

  .section-title-one-line {
    display: block;
    text-align: left;
    font-size: 12px;
    color: ${colors.green};
    text-transform: uppercase;
    font-weight: 700;
    white-space: nowrap;
    overflow: visible;
    word-break: normal;
  }

  /* Keep horizontal scroll INSIDE the table. */
  .ant-table-container {
    overflow: hidden;
  }

  .ant-table-content {
    overflow-x: auto;
  }

  /* Header cells: bottom-align header content */
  .ant-table-thead > tr > th.ant-table-cell {
    align-content: end;
  }

  /* Hover: slightly darken only the grey cells */
  .ant-table-tbody > tr:hover > td.lr-cell-default {
    background-color: #f2f2f2 !important;
  }

  .ant-table-tbody > tr > td {
    padding: 5px 16px;
  }
`;

interface IColumn {
  id: string;
  title: string;
  code: string;
  background: string;
}

interface IRow {
  user: IUser;
  columns: {
    [key: string]: string | number;
  };
}

interface IDayoffDetails {
  dayoff_type: string;
  enddate: string;
  name: string;
  shiftId: string;
  startdate: string;
}

interface ModalProps {
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
  data: IDayoffDetails[];
  columns: any[];
  windowSize: { innerWidth: number };
}

const ModalDayoffDetails: React.FC<ModalProps> = ({ data, visible, setVisible, columns, windowSize }) => {
  const { t } = useTranslation();

  const hide = () => {
    setVisible(false);
  };

  return (
    <Modal
      width={windowSize.innerWidth > 900 ? 1000 : '100%'}
      visible={visible}
      footer={null}
      onCancel={hide}
      onOk={hide}
      title={t('GLOBAL.DETAILS')}
    >
      {data.length > 0 ? (
        <>
          <TableView>
            <Table dataSource={data} columns={columns} rowKey="id" pagination={false} />
          </TableView>
        </>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <span>{t('GLOBAL.NO_DATA')}</span>
        </div>
      )}
    </Modal>
  );
};
