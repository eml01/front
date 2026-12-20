import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IBalanceDay } from '@/types/user/balance-sheet-day.model';

export const useBalanceSheetDetails = (norm?: 'strict' | 'smooth' | 'adden') => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.DATE'),
        dataIndex: 'date',
        render: (text: string, record: IBalanceDay) => {
          return record.date;
        },
      },
      {
        title: t('GLOBAL.TYPE'),
        dataIndex: 'type',
        sorter: (a: IBalanceDay, b: IBalanceDay) => a.type.localeCompare(b.type),
        render: (text: string, record: IBalanceDay) => {
          return record.type;
        },
      },
      {
        title: t('GLOBAL.PLANNED'),
        dataIndex: 'planned',
        render: (text: string, record: IBalanceDay) => {
          const data = Number(record.planned / 60)
            .toFixed(2)
            .split('.');

          const decimal = Number(Number('0.' + data[1]) * 60);

          return `${data[0]}:${decimal >= 0 && decimal <= 9 ? `0${decimal.toFixed(0)}` : decimal.toFixed(0)}`;
        },
      },
      {
        title: t('GLOBAL.CLOCKING'),
        dataIndex: 'clocking',
        render: (text: string, record: IBalanceDay) => {
          const data = Number(record.clocking / 60)
            .toFixed(2)
            .split('.');
          const decimal = Number(Number('0.' + data[1]) * 60);

          return `${data[0]}:${decimal >= 0 && decimal <= 9 ? `0${decimal.toFixed(0)}` : decimal.toFixed(0)}`;
        },
      },
      ...(norm !== 'adden'
        ? [
            {
              title: t('GLOBAL.COUNTER'),
              dataIndex: 'counter',
              render: (text: string, record: IBalanceDay) => {
                const data = Number(record.counter / 60)
                  .toFixed(2)
                  .split('.');
                const decimal = Number(Number('0.' + data[1]) * 60);

                return `${data[0]}:${decimal >= 0 && decimal <= 9 ? `0${decimal.toFixed(0)}` : decimal.toFixed(0)}`;
              },
            },
          ]
        : []),
    ]);
  }, [norm]);

  return { columns };
};
