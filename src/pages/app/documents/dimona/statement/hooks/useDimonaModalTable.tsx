import React, { useEffect, useState } from 'react';
import colors from '@/styles/colors';
import { useTranslation } from 'react-i18next';
import { IV4Dimona } from '@/types/dimona.model';
import { useAppState } from '@/hooks/use-app-state';
import { convertUtcToTimezoneDateAndTime } from '@/utils';

export const useDimonaModalTable = (activeDimona: IV4Dimona | null) => {
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();
  const [columns, setColumns] = useState<any[]>([]);

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.TYPE'),
        dataIndex: 'type',
      },
      {
        title: t('GLOBAL.START'),
        dataIndex: 'periodStart',
        render: (_: string, record: any) => {
          return convertUtcToTimezoneDateAndTime(record.periodStart, activeDepartment);
        },
      },
      {
        title: t('GLOBAL.END'),
        dataIndex: 'periodEnd',
        render: (_: string, record: any) => {
          return convertUtcToTimezoneDateAndTime(record.periodEnd, activeDepartment);
        },
      },
      {
        title: t('GLOBAL.PROCESSED_ON'),
        dataIndex: 'processedAt',
        render: (_: string, record: any) => {
          return convertUtcToTimezoneDateAndTime(record.processedAt, activeDepartment);
        },
      },
      {
        title: t('GLOBAL.ERRORS'),
        dataIndex: 'errors',
        render: (_: string, record: any) => {
          if (!record.errors) {
            return null;
          }

          return (
            <span>
              {record.errors.includes((error: any) => error.blocking) && (
                <i className="icon-attention" style={{ color: colors.red }} />
              )}
              {record.errors.map((error: any) => error.message).join(', ')}
            </span>
          );
        },
      },
    ]);
  }, [activeDimona, activeDepartment]);

  return { columns };
};
