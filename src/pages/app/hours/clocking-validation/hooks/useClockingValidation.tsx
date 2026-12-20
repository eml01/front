import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import colors from '@/styles/colors';
import TableRowActions from '../components/TableRowActions';
import DisplayNameColumn from '@/pages/app/components/DisplayNameColumn';
import { AxiosResponse } from 'axios';
import { useTranslation } from 'react-i18next';
import { IClockingValidation } from '../index';
import { useAppState } from '@/hooks/use-app-state';
import { minutesToHoursAndMinutes2 } from '@/utils';

export const useClockingValidation = (
  onValidate: (clockingIds: string[]) => Promise<AxiosResponse<any>>,
  onCopyFromShift: (clockingId: string) => Promise<AxiosResponse<any>>,
  onDelete: (clockingId: string) => Promise<AxiosResponse<any>>,
  setClockingToAttach: React.Dispatch<React.SetStateAction<string | null>>,
  setSelectedClocking: (value: React.SetStateAction<IClockingValidation | null>) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { activeDepartmentId, userCategories } = useAppState();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'displayName',
        render: (_text: string, record: any) => {
          const { user, shift } = record;
          return <DisplayNameColumn user={user} shift={shift} page="clocking-validation" />;
        },
        sorter: (a: IClockingValidation, b: IClockingValidation) => {
          if (a.user.displayName && b.user.displayName) {
            return a.user.displayName?.localeCompare(b.user.displayName);
          }
        },
      },
      {
        title: t('GLOBAL.USER_CATEGORY_SHORT'),
        dataIndex: ['user', 'category', 'name'],
        render: (_text: string, record: IClockingValidation) => {
          return <span style={{ textTransform: 'capitalize' }}>{record.user.category?.name}</span>;
        },
        onFilter: (value: any, record: IClockingValidation) => record.user.category?.id === value,
        filters: userCategories.map((userCategory) => ({
          value: userCategory.id,
          text: `${
            userCategory.name &&
            userCategory.name.charAt(0).toUpperCase() + userCategory.name.slice(1)
          }`,
        })),
        sorter: (a: IClockingValidation, b: IClockingValidation) => {
          if (a.user.category?.name && b.user.category?.name) {
            return a.user.category?.name.localeCompare(b.user.category?.name);
          }
        },
      },
      {
        title: t('GLOBAL.CONTRACT'),
        dataIndex: 'contract',
        render: (text: any, record: IClockingValidation) => {
          if (record.contract) {
            return record.contract + t('GLOBAL.HOUR_UNIT');
          }
          return null;
        },
        sorter: (a: IClockingValidation, b: IClockingValidation) => {
          if (a.contract && b.contract) {
            return a.contract - b.contract;
          }
        },
      },
      {
        title: t('GLOBAL.DATE'),
        dataIndex: 'date',
        render: (text: any, record: IClockingValidation) => {
          return <span>{moment.unix(record.start).format('L')}</span>;
        },
        sorter: (a: IClockingValidation, b: IClockingValidation) => {
          if (a.start && b.start) {
            return a.start - b.start;
          }
        },
      },
      {
        title: t('GLOBAL.SHIFT'),
        dataIndex: 'shift',
        render: (text: any, record: IClockingValidation) => {
          if (record.shift) {
            return (
              <span>
                {moment.unix(record.shift?.start).format('HH:mm')} - {moment.unix(record.shift?.end).format('HH:mm')}
              </span>
            );
          } else {
            return <i className="icon-attention" style={{ color: colors.red }} />;
          }
        },
        onFilter: (value: any, record: IClockingValidation) => {
          if (value === 'shift') {
            return record.shift !== undefined;
          }

          if (value === 'no-shift') {
            return record.shift == undefined;
          }
        },
        filters: [
          { text: t('GLOBAL.SHIFT'), value: 'shift' },
          { text: t('GLOBAL.FREE_SHIFT'), value: 'no-shift' },
        ],
      },
      {
        title: t('GLOBAL.UNPAID_BREAK_SHORT'),
        dataIndex: 'break',
        render: (text: any, record: IClockingValidation) => {
          if (record.shift) {
            return Math.round(record.shift?.breaks || 0) + 'm';
          } else {
            return <i className="icon-attention" style={{ color: colors.red }} />;
          }
        },
      },
      {
        title: t('GLOBAL.PLANNED'),
        dataIndex: 'planned',
        render: (text: any, record: IClockingValidation) => {
          if (record.shift) {
            const { start, end, breaks = 0 } = record.shift;
            let diff = end - start;
            diff = diff ? diff / 60 : 0;
            diff -= breaks;
            return minutesToHoursAndMinutes2(diff, true).replace('+', '');
          } else {
            return <i className="icon-attention" style={{ color: colors.red }} />;
          }
        },
      },
      {
        title: t('GLOBAL.CLOCKING'),
        dataIndex: 'clocking',
        render: (text: any, record: IClockingValidation) => {
          return (
            <span>
              {moment.unix(record.start).format('HH:mm')} - {moment.unix(record.end).format('HH:mm')}
            </span>
          );
        },
      },
      {
        title: t('GLOBAL.BREAKS'),
        dataIndex: 'breaks',
        render: (text: any, record: IClockingValidation) => {
          return Math.round(record.breaks || 0) + 'm';
        },
      },
      {
        title: t('SCHEDULE.WORKTIME_SHORT'),
        dataIndex: 'real',
        render: (text: any, record: IClockingValidation) => {
          const { start, end, breaks = 0 } = record;
          let diff = end - start;
          diff = diff ? diff / 60 : 0;
          diff -= breaks;
          return minutesToHoursAndMinutes2(diff, true).replace('+', '');
        },
      },
      {
        title: 'Diff.Plan.',
        dataIndex: 'plannedDiff',
        render: (text: any, record: IClockingValidation) => {
          if (record.shift) {
            const {
              start,
              end,
              breaks = 0,
              shift: { start: shiftStart, end: shiftEnd, breaks: shiftBreaks = 0 },
            } = record;
            let clockingDiff = end - start;
            clockingDiff = clockingDiff ? clockingDiff / 60 : 0;
            clockingDiff -= breaks;
            let shiftDiff = shiftEnd - shiftStart;
            shiftDiff = shiftDiff ? shiftDiff / 60 : 0;
            shiftDiff -= shiftBreaks;
            return (
              <span
                style={{
                  backgroundColor:
                    clockingDiff - shiftDiff < 0
                      ? 'rgb(221, 250, 230)'
                      : clockingDiff - shiftDiff == 0
                      ? 'transparent'
                      : 'rgb(250, 221, 221)',
                  padding: '2px 5px',
                }}
              >
                {minutesToHoursAndMinutes2(clockingDiff - shiftDiff, true)}
              </span>
            );
          } else {
            return null;
          }
        },
        filters: [
          { text: t('GLOBAL.POSITIVES'), value: 'positive' },
          { text: t('GLOBAL.NEGATIVES'), value: 'negative' },
          { text: t('GLOBAL.NULL'), value: 'null' },
          { text: t('GLOBAL.NONE'), value: 'none' },
        ],
        onFilter: (value: string, record: IClockingValidation) => {
          if (record.shift) {
            const {
              start,
              end,
              breaks = 0,
              shift: { start: shiftStart, end: shiftEnd, breaks: shiftBreaks = 0 },
            } = record;
            let clockingDiff = end - start;
            clockingDiff = clockingDiff ? clockingDiff / 60 : 0;
            clockingDiff -= breaks;
            let shiftDiff = shiftEnd - shiftStart;
            shiftDiff = shiftDiff ? shiftDiff / 60 : 0;
            shiftDiff -= shiftBreaks;

            if (value === 'positive') {
              return clockingDiff - shiftDiff > 0;
            }

            if (value === 'negative') {
              return clockingDiff - shiftDiff < 0;
            }

            if (value === 'null') {
              return clockingDiff - shiftDiff == 0;
            }
          }

          if (value === 'none') {
            return record.shift == undefined;
          }
        },
      },
      {
        dataIndex: 'actions',
        align: 'right',
        render: (_text: string, clocking: IClockingValidation) => (
          <TableRowActions
            departmentId={activeDepartmentId}
            clocking={clocking}
            handleValidate={onValidate}
            handleCopyFromShift={onCopyFromShift}
            setClockingToAttach={setClockingToAttach}
            handleDelete={onDelete}
            setSelectedClocking={setSelectedClocking}
          />
        ),
      },
    ]);
  }, [activeDepartmentId, userCategories]);

  return { columns };
};
