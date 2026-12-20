import { IDepartment } from '@/types/department.model';
import { IUser } from '@/types/user.model';
import { Table } from 'antd';
import Axios, { AxiosResponse } from 'axios';
import moment from 'moment';
import 'moment-timezone';
import React, { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAttendanceSheetTable } from './hooks';

moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
  user?: IUser;
  department?: IDepartment;
}

const AttendanceSheets: React.FC<Props> = ({ className, user, department }) => {
  const { i18n } = useTranslation(undefined, { useSuspense: false });

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language, user]);

  const onDownload = ({ start, end }: IDataSourceItem): Promise<AxiosResponse<any>> => {
    return Axios.get(`${process.env.REACT_APP_API_URL_V4}/reports/attendance-sheets`, {
      params: {
        departmentId: department?.id,
        start: moment.unix(start).format('YYYY-MM-DD'),
        end: moment.unix(end).format('YYYY-MM-DD'),
        recordId: user?.recordId,
      },
    });
  };

  const { columns } = useAttendanceSheetTable(user, onDownload);

  const dataSource = useCallback(() => {
    const dataSource = [];
    const start = moment().startOf('month');
    for (let index = 0; index < 12; index++) {
      start.subtract(1, 'month');
      dataSource.push({
        start: start.unix(),
        end: moment(start).endOf('month').unix(),
      });
    }
    return dataSource;
  }, []);

  return (
    <div className={className}>
      <Table dataSource={dataSource()} columns={columns} rowKey="start" pagination={false} />
    </div>
  );
};

export default AttendanceSheets;

export interface IDataSourceItem {
  start: number;
  end: number;
}
