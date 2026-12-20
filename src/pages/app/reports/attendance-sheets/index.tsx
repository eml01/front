import TableView from '@/layouts/TableView';
import { BackTop, message, Table } from 'antd';
import Axios, { AxiosResponse } from 'axios';
import moment, { Moment } from 'moment';
import 'moment-timezone';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from './components/Header';
import { useAttendanceSheetTable, useBulkExportAttendanceSheets } from './hooks';
import { useAppState } from '@/hooks/use-app-state';
import { IUser } from '@/types/user.model';
moment.tz.setDefault('Atlantic/Reykjavik');

const AppReportsAttendanceSheets: React.FC = () => {
  const { activeDepartmentId, activeSection, loadingUsers, users } = useAppState();
  const { i18n, t } = useTranslation(undefined, { useSuspense: false });
  const [rangePickerValues, setRangePickerValues] = useState<[Moment, Moment]>([
    moment().startOf('month'),
    moment().endOf('month'),
  ]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<IUser[]>([]);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  const onDownload = (recordId: string): Promise<AxiosResponse<any>> => {
    const [start, end] = rangePickerValues;
    return Axios.get(`${process.env.REACT_APP_API_URL_V4}/reports/attendance-sheets`, {
      params: {
        departmentId: activeDepartmentId,
        sectionId: activeSection,
        start: start.format('YYYY-MM-DD'),
        end: end.format('YYYY-MM-DD'),
        recordId,
      },
    });
  };

  const { columns } = useAttendanceSheetTable(rangePickerValues, onDownload);
  const { bulkExport, isLoading: loadingBulkDownload } = useBulkExportAttendanceSheets(() => {
    message.success(t('REPORTS.ATTENDANCE_SHEETS.BULK_DOWNLOAD_SUCCESS'));
    setSelectedRowKeys([]);
  });

  const onBulkDownload = () => {
    const [start, end] = rangePickerValues;
    bulkExport({
      start: start.format('YYYY-MM-DD'),
      end: end.format('YYYY-MM-DD'),
      recordIds: selectedRowKeys.map((user) => user.recordId!),
    });
  };

  const categories = useMemo(() => {
    const names = users.map((u) => u.category?.name).filter(Boolean) as string[];
    return [...new Set(names)];
  }, [users]);

  const dataSource = useMemo(() => {
    let filtered = users;
    if (selectedUsers.length) {
      filtered = filtered.filter((user) => selectedUsers.includes(user.recordId!));
    }
    if (selectedCategories.length) {
      filtered = filtered.filter((user) => selectedCategories.includes(user.category?.name || ''));
    }
    return filtered;
  }, [users, selectedUsers, selectedCategories]);

  const rowSelection = {
    type: 'checkbox' as const,
    selectedRowKeys: selectedRowKeys.map((user) => user.recordId),
    onChange: (_keys: React.Key[], selectedRows: IUser[]) => {
      setSelectedRowKeys(selectedRows);
    },
  };

  return (
    <TableView>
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
        categories={categories}
        loadingUsers={loadingUsers}
        users={users}
        selectedRowKeys={selectedRowKeys}
        onBulkDownload={onBulkDownload}
        loadingBulkDownload={loadingBulkDownload}
      />
      <Table
        dataSource={dataSource}
        columns={columns}
        rowKey="recordId"
        pagination={false}
        rowSelection={rowSelection}
      />
    </TableView>
  );
};

export default AppReportsAttendanceSheets;
