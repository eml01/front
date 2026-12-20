import React, { useEffect, useState } from 'react';
import colors from '@/styles/colors';
import { MONTHS } from '@/utils';
import { Button, Input, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { IBalanceSheet } from '@/types/user/balance-sheet.model';

export const useAddendumTable = (
  activeRow: IBalanceSheet | null,
  currentBase: string | null,
  currentModified: string | null,
  onSave: (record: IBalanceSheet, input: 'base' | 'modified', value: string | null) => void,
  onChangeBase: (e: React.ChangeEvent<HTMLInputElement>, record: IBalanceSheet) => void,
  onChangeModified: (e: React.ChangeEvent<HTMLInputElement>, record: IBalanceSheet) => void,
  onRowClick: (record: IBalanceSheet) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.YEAR'),
        dataIndex: 'year',
        align: 'center',
        sorter: (a: IBalanceSheet, b: IBalanceSheet) => a.year - b.year,
        render: (text: string, record: IBalanceSheet) => {
          return record.year.toString();
        },
      },
      {
        title: t('GLOBAL.MONTH'),
        dataIndex: 'month',
        align: 'center',
        render: (text: string, record: IBalanceSheet) => {
          return t(`GLOBAL.${MONTHS[record.month - 1]}`);
        },
      },
      {
        title: 'Cont.',
        dataIndex: 'weeklyHours',
        align: 'center',
        sorter: (a: IBalanceSheet, b: IBalanceSheet) => (a.weeklyHours || 0) - (b.weeklyHours || 0),
        render: (text: string, record: IBalanceSheet) => {
          if (!record.weeklyHours) return;

          return Math.round(Number(record.weeklyHours / 60));
        },
      },
      {
        title: 'Base',
        dataIndex: 'base',
        width: 175,
        align: 'center',
        render: (text: string, record: IBalanceSheet) => {
          const value = record.modified_norm || record.modified_norm == 0 ? record.modified_norm : record.norm;
          const modified = record.modified_norm !== null;

          if (value == null) return;

          const data = Number(value / 60)
            .toFixed(2)
            .split('.');
          const decimal = Number(Number('0.' + data[1]) * 60);
          const minute = decimal.toFixed(0);
          const display_save = activeRow?.year === record.year && activeRow.month === record.month;

          return (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Input
                className={modified ? 'modified' : ''}
                value={
                  currentBase !== null && display_save
                    ? currentBase
                    : `${data[0]}:${decimal >= 0 && decimal <= 9 ? `0${minute}` : minute}`
                }
                defaultValue={`${data[0]}:${decimal}`}
                maxLength={6}
                onChange={(e) => onChangeBase(e, record)}
              />
              {modified && (
                <i
                  className="icon-delete"
                  style={{ color: colors.red, cursor: 'pointer' }}
                  onClick={() => onSave(record, 'base', 'null')}
                />
              )}
              {currentBase !== null && display_save && (
                <Button
                  type="primary"
                  style={{ cursor: 'pointer', border: 'none', marginLeft: 5 }}
                  onClick={() => onSave(record, 'base', null)}
                >
                  <Tooltip title={t('GLOBAL.SAVE')}>
                    <i className="icon-ok" />
                  </Tooltip>
                </Button>
              )}
            </div>
          );
        },
      },
      {
        title: t('GLOBAL.PLANNED'),
        dataIndex: 'planned',
        align: 'center',
        sorter: (a: IBalanceSheet, b: IBalanceSheet) => a.planned - b.planned,
        render: (text: string, record: IBalanceSheet) => {
          return Math.round(Number(record.planned / 60));
        },
      },
      {
        title: t('GLOBAL.CLOCKING'),
        dataIndex: 'clocking',
        align: 'center',
        sorter: (a: IBalanceSheet, b: IBalanceSheet) => a.clocking - b.clocking,
        render: (text: string, record: IBalanceSheet) => {
          return Math.round(Number(record.clocking / 60));
        },
      },
      {
        title: t('GLOBAL.TOTAL'),
        dataIndex: 'total',
        align: 'center',
        sorter: (a: IBalanceSheet, b: IBalanceSheet) => a.clocking + a.planned - (b.clocking + b.planned),
        render: (text: string, record: IBalanceSheet) => {
          return `${Math.round(Number(record.planned / 60)) + Math.round(Number(record.clocking / 60))}`;
        },
      },
      {
        title: t('GLOBAL.COUNTER'),
        dataIndex: 'counter',
        align: 'center',
        sorter: (a: IBalanceSheet, b: IBalanceSheet) => (a.counter || 0) - (b.counter || 0),
        render: (text: string, record: IBalanceSheet) => {
          if (!record.counter) return '';
          const data = Number(record.counter / 60)
            .toFixed(2)
            .split('.');

          const decimal = Number(Number('0.' + data[1]) * 60);
          const minute = decimal.toFixed(0);

          return `${data[0]}:${decimal >= 0 && decimal <= 9 ? `0${minute}` : minute}`;
        },
      },
      {
        title: t('GLOBAL.BALANCE'),
        dataIndex: 'modification',
        align: 'center',
        width: 200,
        render: (text: string, record: IBalanceSheet) => {
          const value =
            record.modified_balance || record.modified_balance == 0 ? record.modified_balance : record.balance;
          const modified = record.modified_balance !== null;

          if (value == null) return;

          const data = Number(value / 60)
            .toFixed(2)
            .split('.');

          const decimal = Number(Number('0.' + data[1]) * 60);
          const minute = decimal.toFixed(0);
          const display_save = activeRow?.year === record.year && activeRow.month === record.month;

          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Input
                className={modified ? 'modified' : ''}
                value={
                  currentModified !== null && display_save
                    ? currentModified
                    : `${data[0]}:${decimal >= 0 && decimal <= 9 ? `0${minute}` : minute}`
                }
                defaultValue={value ? `${Math.round(Number(value / 60))}` : ''}
                maxLength={6}
                onChange={(e) => onChangeModified(e, record)}
                id="current-modified"
              />
              {modified && (
                <i
                  className="icon-delete"
                  style={{ color: colors.red, cursor: 'pointer' }}
                  onClick={() => onSave(record, 'modified', 'null')}
                />
              )}
              {currentModified !== null && display_save && (
                <Button
                  type="primary"
                  style={{ cursor: 'pointer', border: 'none', marginLeft: 5 }}
                  onClick={() => onSave(record, 'modified', null)}
                >
                  <Tooltip title={t('GLOBAL.SAVE')}>
                    <i className="icon-ok" />
                  </Tooltip>
                </Button>
              )}
            </div>
          );
        },
      },
      {
        title: '',
        width: 50,
        render: (text: string, record: IBalanceSheet) => {
          return (
            <Button type="ghost" style={{ cursor: 'pointer' }} onClick={() => onRowClick(record)}>
              <Tooltip title={t('GLOBAL.DETAILS')}>
                <i className="icon-eye" />
              </Tooltip>
            </Button>
          );
        },
      },
    ]);
  }, [activeRow, currentBase, currentModified]);

  return { columns };
};
