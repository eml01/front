import { IPaySheetAbsenceRow } from '@/types/pay-periods/pay-sheet.model';
import { convertDecimalHourToTime } from '@/utils';
import { Input } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const useAbsenceTable = (format: 'h,m' | 'hhmm', onSearch: (e: React.ChangeEvent<HTMLInputElement>) => void) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        key: 'name',
        className: 'user',
        title: <Input placeholder={t('GLOBAL.SEARCH')} onChange={onSearch} />,
        render(value: any, record: IPaySheetAbsenceRow) {
          return (
            <a
              href={`/app/team/collaborators/${record.record_id}`}
              style={{ textDecoration: 'underline' }}
            >{`${record.name}`}</a>
          );
        },
        fixed: 'left',
      },
      {
        title: 'Payées',
        align: 'center',
        className: 'group payed',
        children: [
          {
            key: 'public-holiday',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.HOLIDAYS'),
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.public_holiday, format)}`;
            },
          },
          {
            key: 'paid-leave',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.PAID_LEAVES'),
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.paid_holiday, format)}`;
            },
          },
          {
            key: 'rtt',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.RTT'),
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.rtt, format)}`;
            },
          },
          {
            key: 'rcr',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.RCR'),
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.rcr, format)}`;
            },
          },
          {
            key: 'other',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.OTHER_PAID'),
            className: 'group',
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.other_days, format)}`;
            },
          },
        ],
      },
      {
        title: 'Non-rémunérées',
        className: 'group not-payed',
        align: 'center',
        children: [
          // {
          //   key: '',
          //   title: 'Entrée/sortie (h)',
          //   align: 'center',
          //   render(value: any, record: IPaySheetAbsenceRow) {},
          // },
          // {
          //   key: 'late',
          //   title: 'Retard (h)',
          //   align: 'center',
          //   render(value: any, record: IPaySheetAbsenceRow) {},
          // },
          {
            key: 'unjustified',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.UNJUSTIFIED'),
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.unjustified, format)}`;
            },
          },
          {
            key: 'justified',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.JUSTIFIED'),
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.justified, format)}`;
            },
          },
          {
            key: 'leave-without-pay',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.LEAVE_WITHOUT_PAID'),
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.unpaid_holiday, format)}`;
            },
          },
          {
            key: '',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.SUSPENSION'),
            className: 'group',
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.suspension, format)}`;
            },
          },
        ],
      },
      {
        title: 'Indemnisées',
        align: 'center',
        className: 'returned',
        children: [
          {
            key: 'entry-exit',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.ENTRY_EXIT'),
          },
          {
            key: 'late',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.LATE'),
          },
          {
            key: 'sick',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.SICK'),
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.sick_leave, format)}`;
            },
          },
          {
            key: 'others',
            align: 'center',
            title: t('REPORTS.PAY_PERIODS.ABSENCE_TABLE.OTHER_UNPAID'),
            render(value: any, record: IPaySheetAbsenceRow) {
              return `${convertDecimalHourToTime(record.other_hours, format)}`;
            },
          },
        ],
      },
    ]);
  }, [format]);

  return { columns };
};
