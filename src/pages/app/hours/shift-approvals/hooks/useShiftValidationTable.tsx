import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import TableRowActions from '../components/TableRowActions';
import DisplayNameColumn from '@/pages/app/components/DisplayNameColumn';
import TimePickerFormItem from '@/pages/app/components/TimePickerFormItem';
import { AxiosResponse } from 'axios';
import { IShift } from '@/types/shift.model';
import { useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { minutesToHoursAndOrMinutes } from '@/utils';
import { Form, FormInstance, InputNumber, Space } from 'antd';

export const useClockingValidationTable = (
  form: FormInstance,
  onShiftToDelete: (shiftId: string) => void,
  onValidate: (shiftId: string) => Promise<void | AxiosResponse<any>>,
  onChangeStartDate: ({
    shiftId,
    hour,
    minute,
  }: {
    shiftId: string;
    hour: number | null;
    minute: number | null;
  }) => void,
  onChangeEndDate: ({ shiftId, hour, minute }: { shiftId: string; hour: number | null; minute: number | null }) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const history = useHistory();
  const { i18n, t } = useTranslation();
  const { activeDepartment } = useAppState();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'displayName',
        render: (_text: string, shift: IShift) => {
          return (
            <DisplayNameColumn
              user={shift.user!}
              onClick={() => history.push(`/app/team/collaborators/${shift.user!.recordId!}`)}
            />
          );
        },
        sorter: (a: IShift, b: IShift) => a.user?.displayName?.localeCompare(b.user?.displayName || '') || 0,
      },
      {
        title: t('GLOBAL.USER_CATEGORY_SHORT'),
        dataIndex: 'status',
        render: (_text: string, shift: IShift) => {
          return <Space>{shift?.user?.userType?.name}</Space>;
        },
        sorter: (a: IShift, b: IShift) => a.user?.userType?.name?.localeCompare(b.user?.userType?.name || '') || 0,
      },
      {
        title: t('GLOBAL.DATE'),
        dataIndex: 'date',
        render: (_text: string, shift: IShift) => {
          return <Space>{moment.unix(shift.start!).format('LL')}</Space>;
        },
        sorter: (a: IShift, b: IShift) => a.start! - b.start!,
      },
      {
        title: t('GLOBAL.START'),
        dataIndex: 'start',
        width: 100,
        render: (_text: string, shift: IShift) => {
          return (
            <React.Fragment>
              <Form.Item name={`shift_${shift.id}_start`} style={{ display: 'none' }}>
                <InputNumber disabled={true} />
              </Form.Item>
              <TimePickerFormItem
                allowClear={false}
                name={`shift_${shift.id}_start_time`}
                start={moment.unix(shift.start!).startOf('day').unix()}
                style={{ marginBottom: 0 }}
                changeTime={({ hour, minute }) => onChangeStartDate({ hour, minute, shiftId: shift.id! })}
              />
            </React.Fragment>
          );
        },
      },
      {
        title: t('GLOBAL.END'),
        dataIndex: 'end',
        width: 100,
        render: (_text: string, shift: IShift) => {
          return (
            <React.Fragment>
              <Form.Item name={`shift_${shift.id}_end`} style={{ display: 'none' }}>
                <InputNumber disabled={true} />
              </Form.Item>
              <TimePickerFormItem
                allowClear={false}
                name={`shift_${shift.id}_end_time`}
                displayDuration={true}
                start={form.getFieldValue(`shift_${shift.id}_start`)}
                style={{ marginBottom: 0 }}
                changeTime={({ hour, minute }) => onChangeEndDate({ hour, minute, shiftId: shift.id! })}
              />
            </React.Fragment>
          );
        },
      },
      {
        title: t('SCHEDULE.WORKTIME_SHORT'),
        dataIndex: 't.preste',
        render: (_text: string, shift: IShift) => {
          const worktimeInMinutes = (shift.worktime && shift.worktime / 60) || 0;
          return <Space>{minutesToHoursAndOrMinutes(worktimeInMinutes)}</Space>;
        },
      },
      {
        title: t('GLOBAL.BREAKS'),
        dataIndex: 'pauses',
        render: (_text: string, shift: IShift) => {
          const totalPauses = (shift.pause?.paid || 0) + (shift.pause?.unpaid || 0);
          const totalPausesInMinutes = (totalPauses && totalPauses / 60) || 0;
          return <Space>{minutesToHoursAndOrMinutes(totalPausesInMinutes)}</Space>;
        },
      },
      {
        title: t('SCHEDULE.TOTAL_WORKED_SHORT'),
        dataIndex: 'totalWorked',
        render: (_text: string, shift: IShift) => {
          const effectiveWorktimeInMinutes = (shift.effectiveWorktime && shift.effectiveWorktime / 60) || 0;
          return <Space>{minutesToHoursAndOrMinutes(effectiveWorktimeInMinutes)}</Space>;
        },
      },
      {
        title: t('GLOBAL.COST'),
        dataIndex: 'cout',
        render: (_text: string, shift: IShift) => {
          return (
            <Space>
              {new Intl.NumberFormat(i18n.language, {
                style: 'currency',
                currency: activeDepartment?.currency || 'EUR',
              }).format(shift.price || 0)}
            </Space>
          );
        },
        sorter: (a: IShift, b: IShift) => (a.price || 0) - (b.price || 0),
      },
      {
        dataIndex: 'actions',
        displayName: 'actions',
        render: (_text: string, shift: IShift) => (
          <TableRowActions shift={shift} handleDelete={() => onShiftToDelete(shift.id!)} handleValidate={onValidate} />
        ),
      },
    ]);
  }, [activeDepartment, form]);

  return { columns };
};
