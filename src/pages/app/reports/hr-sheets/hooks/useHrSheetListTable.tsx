import React, { useEffect, useState } from 'react';
import colors from '@/styles/colors';
import moment, { Moment } from 'moment/moment';
import { Link } from 'react-router-dom';
import { isNullOrUndefined } from '@/utils';
import { Button, Checkbox, Form } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { IHrSheet } from '@/pages/app/reports/hr-sheets';
import { CheckOutlined, WarningOutlined } from '@ant-design/icons';

export const useHrSheetListTable = (
  datePickerValue: Moment,
  selectedIds: any[],
  onChangeSelectIds: (selectedIds: any[]) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { userCategories } = useAppState();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.ID'),
        dataIndex: 'recordId',
        sorter: (a: IHrSheet, b: IHrSheet) => +a.recordId - +b.recordId,
      },
      {
        title: 'SSA-ID',
        dataIndex: 'ssaId',
        sorter: (a: IHrSheet, b: IHrSheet) => +a.ssaId - +b.ssaId,
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'displayName',
        render: (text: any, record: IHrSheet) => {
          const { recordId, firstName, lastName, ssa } = record || {};
          const User = recordId ? (
            <Link to={`/app/team/collaborators/${recordId}`}>
              {lastName} {firstName}
            </Link>
          ) : (
            <span>
              {lastName} {firstName}
            </span>
          );

          const Icon = isNullOrUndefined(ssa) ? null : ssa ? (
            <CheckOutlined style={{ color: colors.green, marginRight: 10 }} />
          ) : (
            <WarningOutlined style={{ color: colors.red, marginRight: 10 }} />
          );

          return (
            <div>
              {Icon}
              {User}
            </div>
          );
        },
        sorter: (a: IHrSheet, b: IHrSheet) => a.displayName.localeCompare(b.displayName),
      },
      {
        title: t('GLOBAL.PERIOD'),
        dataIndex: 'start',
        render: (text: any, record: IHrSheet) => {
          return <span style={{ textTransform: 'capitalize' }}>{moment.unix(record.start!).format('MMMM YYYY')}</span>;
        },
      },
      {
        title: t('GLOBAL.USER_CATEGORY_SHORT'),
        dataIndex: ['status', 'name'],
        render: (text: any, record: IHrSheet) => {
          return <span style={{ textTransform: 'capitalize' }}>{text}</span>;
        },
      },
      {
        title: t('GLOBAL.PLANNED'),
        dataIndex: 'hours',
        sorter: (a: IHrSheet, b: IHrSheet) => +a.hours - +b.hours,
      },
      {
        title: t('GLOBAL.WORKED'),
        dataIndex: 'clocking',
        sorter: (a: IHrSheet, b: IHrSheet) => a.clocking - b.clocking,
      },
      {
        title: t('GLOBAL.ABSENCES'),
        dataIndex: 'dayoffs',
        sorter: (a: IHrSheet, b: IHrSheet) => +a.dayoffs - +b.dayoffs,
      },
      {
        title: t('GLOBAL.VALIDATED'),
        dataIndex: 'validated',
        render: (text: any, record: IHrSheet) => {
          return (
            <Form.Item name={record.recordId} valuePropName="checked" noStyle>
              {record.validated ? (
                <>
                  <i className="icon-ok-circled" style={{ color: colors.green }} />
                  {record.viewmode == 'PLANNED' && <span>📅</span>}
                  {record.viewmode == 'CLOCKIN' && <span>⏱️</span>}
                </>
              ) : (
                <i className="icon-delete" style={{ color: colors.red }} />
              )}
            </Form.Item>
          );
        },
        sorter: (a: IHrSheet, b: IHrSheet) => +a.validated - +b.validated,
      },
      {
        dataIndex: 'actions',
        render: (text: any, record: IHrSheet) => {
          const { recordId } = record;
          return (
            <>
              <Link to={`${recordId}/${datePickerValue.unix()}`}>
                <Button type="primary">{t('GLOBAL.DETAIL')}</Button>
              </Link>
              <Checkbox
                checked={selectedIds.includes(recordId)}
                style={{ marginLeft: 15 }}
                onChange={(e) => {
                  onChangeSelectIds(
                    e.target.checked ? [...selectedIds, recordId] : selectedIds.filter((id) => id !== recordId),
                  );
                }}
              />
            </>
          );
        },
      },
    ]);
  }, [datePickerValue, selectedIds, userCategories]);

  return { columns };
};
