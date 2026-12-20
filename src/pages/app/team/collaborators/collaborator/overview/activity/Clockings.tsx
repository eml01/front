import { message, Table } from 'antd';
import React, { useEffect, useState } from 'react';
import moment from 'moment';
import 'moment-timezone';
import { useTranslation } from 'react-i18next';
import { IUser } from '@/types/user.model';
import axios from 'axios';
import { useClockingsTable } from './hooks';

moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  user?: IUser;
  departmentId?: string;
}

export interface IClocking {
  id: string;
  recordId: string;
  start: number;
  end?: number;
}

const Clockings: React.FC<Props> = ({ user, departmentId }) => {
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const [loading, setLoading] = useState<boolean>(false);
  const [clockings, setClockings] = useState<IClocking[]>([]);
  const { columns } = useClockingsTable();

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  useEffect(() => {
    setLoading(true);
    const cancelTokenSource = axios.CancelToken.source();
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/clockings/user/${user?.recordId}`, {
        params: {
          departmentId,
          type: 'all',
          limit: 10,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        setClockings(response.data.clockings);
        setLoading(false);
      })
      .catch(() => {
        message.error(t('CLOCKINGS.MESSAGE_LOADING_ERROR'));
        setLoading(false);
      });
    return () => {
      cancelTokenSource.cancel();
    };
  }, [user, departmentId]);

  return <Table dataSource={clockings} columns={columns} rowKey="id" loading={loading} pagination={false} />;
};

export default Clockings;
