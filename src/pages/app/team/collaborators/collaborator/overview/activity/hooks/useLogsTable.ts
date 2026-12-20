import { useEffect, useState } from 'react';
import moment from 'moment/moment';
import { ILog } from '@/types/log.model';
import { useTranslation } from 'react-i18next';

export const useLogsTable = () => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.DATE'),
        dataIndex: 'data',
        sorter: (a: ILog, b: ILog) => a.dateCreated! - b.dateCreated!,
        render: (text: string, record: ILog) => {
          return moment.unix(record.dateCreated!).format('L');
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
      },
      {
        title: t('GLOBAL.COMMENT'),
        dataIndex: 'comment',
      },
    ]);
  }, []);

  return { columns };
};
