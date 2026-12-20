import { useAppState } from '@/hooks/use-app-state';
import { IPaySheet, IPaySheetRow } from '@/types/pay-periods/pay-sheet.model';
import { convertDecimalHourToTime, handleError } from '@/utils';
import { Input } from 'antd';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const useWorkedTable = (
  format: 'h,m' | 'hhmm',
  paySheet: IPaySheet | null,
  onSearch: (e: React.ChangeEvent<HTMLInputElement>) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const [payrollSettings, setPayrollSettings] = useState<any>(null);
  const { t } = useTranslation();
  const { activeDepartmentId } = useAppState();

  useEffect(() => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/settings/payroll`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setPayrollSettings(data.data);
      })
      .catch((err) => {
        handleError(err);
      });
  }, [paySheet]);

  useEffect(() => {
    setColumns([
      {
        key: 'name',
        title: <Input placeholder={t('GLOBAL.SEARCH')} onChange={onSearch} />,
        className: 'user',
        render(value: any, record: IPaySheetRow) {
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
        key: 'contract',
        align: 'center',
        title: t('REPORTS.PAY_PERIODS.WORKED_TABLE.CONTRACT_HOURS'),
        render(value: any, record: IPaySheetRow) {
          return `${convertDecimalHourToTime(record.contract_hours, format)}`;
        },
      },
      {
        key: 'worked',
        align: 'center',
        title: t('REPORTS.PAY_PERIODS.WORKED_TABLE.WORKED_HOURS'),
        render(value: any, record: IPaySheetRow) {
          return `${convertDecimalHourToTime(record.worked_time, format)}`;
        },
      },
      {
        key: 'normal_hours',
        align: 'center',
        title: t('REPORTS.PAY_PERIODS.WORKED_TABLE.NORMAL_HOURS'),
        render(value: any, record: IPaySheetRow) {
          // if (record.normal_hours <= 0) return '-';
          // return `${convertDecimalHourToTime(record.normal_hours, format)}`;

          return '-';
        },
      },
      {
        key: 'missing',
        align: 'center',
        title: t('REPORTS.PAY_PERIODS.WORKED_TABLE.MISSING_HOURS'),
        render(value: any, record: IPaySheetRow) {
          if (record.missing_hours <= 0) return '-';
          return `${convertDecimalHourToTime(record.missing_hours, format)}`;
        },
      },
      {
        key: 'supp-1',
        align: 'center',
        className: 'supp',
        title: `${t('REPORTS.PAY_PERIODS.WORKED_TABLE.EXTRA_1')} ${
          payrollSettings ? `${payrollSettings.extra_hours_slot1_increase}%` : ''
        }`,
        render(value: any, record: IPaySheetRow) {
          return `${convertDecimalHourToTime(record.overtime_25, format)}`;
        },
      },
      {
        key: 'supp-2',
        align: 'center',
        className: 'supp',
        title: `${t('REPORTS.PAY_PERIODS.WORKED_TABLE.EXTRA_2')} ${
          payrollSettings ? `${payrollSettings.extra_hours_slot2_increase}%` : ''
        }`,
        render(value: any, record: IPaySheetRow) {
          return `${convertDecimalHourToTime(record.overtime_50, format)}`;
        },
      },
      {
        key: 'comp-1',
        align: 'center',
        className: 'comp',
        title: `${t('REPORTS.PAY_PERIODS.WORKED_TABLE.COMP_1')} ${
          payrollSettings ? `${payrollSettings.additional_hours_slot1_increase}%` : ''
        }`,
        render(value: any, record: IPaySheetRow) {
          return `${convertDecimalHourToTime(record.extra_hours_10, format)}`;
        },
      },
      {
        key: 'comp-2',
        align: 'center',
        className: 'comp',
        title: `${t('REPORTS.PAY_PERIODS.WORKED_TABLE.COMP_2')} ${
          payrollSettings ? `${payrollSettings.additional_hours_slot2_increase}%` : ''
        }`,
        render(value: any, record: IPaySheetRow) {
          return `${convertDecimalHourToTime(record.extra_hours_25, format)}`;
        },
      },
      {
        key: 'holidays',
        align: 'center',
        title: t('REPORTS.PAY_PERIODS.WORKED_TABLE.HOLIDAYS'),
        render(value: any, record: IPaySheetRow) {
          return `${convertDecimalHourToTime(record.overtime_holidays + record.overtime_may, format)}`;
        },
      },
      {
        key: 'night-1',
        align: 'center',
        title: `${t('REPORTS.PAY_PERIODS.WORKED_TABLE.NIGHT_1')} ${
          payrollSettings ? `${payrollSettings.night_hours_slot1_increase}%` : ''
        }`,
        render(value: any, record: IPaySheetRow) {
          return `${convertDecimalHourToTime(record.night_early, format)}`;
        },
      },
      {
        key: 'night-1',
        align: 'center',
        title: `${t('REPORTS.PAY_PERIODS.WORKED_TABLE.NIGHT_2')} ${
          payrollSettings ? `${payrollSettings.night_hours_slot2_increase}%` : ''
        }`,
        render(value: any, record: IPaySheetRow) {
          return `${convertDecimalHourToTime(record.night_late, format)}`;
        },
      },
    ]);
  }, [format, payrollSettings]);

  return { columns };
};
