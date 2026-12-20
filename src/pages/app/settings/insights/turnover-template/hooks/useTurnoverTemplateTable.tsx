import React, { useEffect, useState } from 'react';
import { uniqueId } from 'lodash';
import { Form, InputNumber } from 'antd';
import { useTranslation } from 'react-i18next';
import { FormInstance } from 'antd/es/form/Form';
import { ColumnsType } from 'antd/es/table/interface';
import { ComponentCreateTemplate, TemplateData, V4TurnoverTemplateResponse } from '../types';

export const useTurnoverTemplateTable = (
  form: FormInstance,
  hours: number[],
  manualStaffCalculation: boolean,
  template: ComponentCreateTemplate | V4TurnoverTemplateResponse | undefined,
) => {
  const [columns, setColumns] = useState<ColumnsType<TemplateData>>([]);
  const { t } = useTranslation();

  useEffect(() => {
    if (!template || !template?.details) return;

    const tableColumns: ColumnsType<TemplateData> = [
      {
        dataIndex: 'day',
        fixed: 'left',
      },
      ...hours.map((hour) => ({
        className: 'input-cell',
        key: uniqueId(),
        title: `${hour <= 9 ? `0${hour}` : hour}${t('GLOBAL.HOURS_SHORT')}`,
        render(_: any, record: TemplateData) {
          const value = form.getFieldValue(['data', `${record.id}_${hour}`]);
          return (
            <Form.Item name={['data', `${record.id}_${hour}`]}>
              <InputNumber
                className={`percentage-input ${value > 0 ? 'hasValue' : ''}`}
                placeholder={'0'}
                type={'number'}
                min={0}
                max={999}
              />
            </Form.Item>
          );
        },
      })),
    ];

    if (!manualStaffCalculation) {
      tableColumns.splice(1, 0, {
        dataIndex: 'total',
        title: t('GLOBAL.TOTAL'),
        fixed: 'left',
        width: 70,
        render(_: any, record: TemplateData) {
          return <div className={record.sum > 100 ? 'over' : ''}>{Math.round(record.sum * 100) / 100}%</div>;
        },
      });
    }

    setColumns(tableColumns);
  }, [template, manualStaffCalculation, hours, form]);

  return { columns };
};
