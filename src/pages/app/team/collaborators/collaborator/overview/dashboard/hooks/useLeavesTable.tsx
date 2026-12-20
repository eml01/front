import { Button } from 'antd';
import moment from 'moment/moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IDayoffDetails } from '../Leaves';

export const useLeavesTable = (onShiftClick: (detail: IDayoffDetails) => void) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
      },
      {
        title: t('GLOBAL.DURATION'),
        render: (text: string, record: IDayoffDetails) => {
          const start_moment = moment(record.startdate);
          const end_moment = moment(record.enddate);
          const duration = Number(moment.duration(end_moment.diff(start_moment)).asHours().toFixed(2));
          return (
            <span>
              {duration} {t('GLOBAL.HOURS')}
            </span>
          );
        },
      },
      {
        title: t('GLOBAL.START'),
        dataIndex: 'startdate',
        sorter: (a: IDayoffDetails, b: IDayoffDetails) => moment(a.startdate).unix() - moment(b.startdate).unix(),
        render: (text: string, record: IDayoffDetails) => {
          return moment(record.startdate).format('L HH:mm');
        },
      },
      {
        title: t('GLOBAL.END'),
        dataIndex: 'enddate',
        sorter: (a: IDayoffDetails, b: IDayoffDetails) => moment(a.enddate).unix() - moment(b.enddate).unix(),
        render: (text: string, record: IDayoffDetails) => {
          return moment(record.enddate).format('L HH:mm');
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        render: (text: string, record: IDayoffDetails) => {
          return (
            <Button htmlType="button" type="primary" onClick={() => onShiftClick(record)}>
              {t('GLOBAL.SEE_SHIFT')}
            </Button>
          );
        },
      },
    ]);
  }, []);

  return { columns };
};
