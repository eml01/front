import { useEffect, useState } from 'react';
import moment from 'moment/moment';
import { IClocking } from '../Clockings';
import { useTranslation } from 'react-i18next';

export const useClockingsTable = () => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: 'ID',
        dataIndex: 'id',
      },
      {
        title: t('GLOBAL.START'),
        dataIndex: 'start',
        sorter: (a: IClocking, b: IClocking) => a.start! - b.start!,
        render: (text: string, record: IClocking) => {
          return moment.unix(record.start!).format('L - HH:mm');
        },
      },
      {
        title: t('GLOBAL.END'),
        dataIndex: 'end',
        sorter: (a: IClocking, b: IClocking) => a.start! - b.start!,
        render: (text: string, record: IClocking) => {
          if (record.end) {
            return moment.unix(record.end!).format('L - HH:mm');
          }
        },
      },
    ]);
  }, []);

  return { columns };
};
