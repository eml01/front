import React, { useEffect, useState } from 'react';
import { Select } from 'antd';
import { capitalize } from '@/utils';
import { SelectValue } from 'antd/es/select';
import { useTranslation } from 'react-i18next';
import { MenuOutlined } from '@ant-design/icons';
import { AlignType } from '@/types/alignType.model';
import { SortableHandle } from 'react-sortable-hoc';
import { IReportTemplateColumnField, IReportTemplateField } from '@/types/report-template.model';

const DragHandle = SortableHandle(() => <MenuOutlined style={{ cursor: 'pointer', color: '#999' }} />);

export const useCustomFieldTable = (
  fields: IReportTemplateField[],
  columnFields: IReportTemplateColumnField[],
  onRemoveColumnField: (field: IReportTemplateColumnField) => void,
  onFieldChange: (e: SelectValue, option: any, record: IReportTemplateColumnField) => void,
  onChangeFormat: (value: SelectValue, record: IReportTemplateColumnField, time: boolean, attribute: boolean) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: '',
        dataIndex: 'sort',
        width: 30,
        className: 'drag-visible',
        render: () => <DragHandle />,
      },
      {
        title: t('GLOBAL.ID'),
        width: '50%',
        render: (text: string, record: IReportTemplateColumnField) => {
          const found = columnFields.find((columnField) => columnField.id == record.id);
          let foundField = null;
          if (found) {
            const type = found && found.id && typeof found.id !== 'number' && found.id.split('.')[0];
            foundField = fields.find((field) => field.type == type)?.fields.find((field) => field.id == found.id);
          }

          return (
            <Select
              defaultValue={foundField && typeof foundField.id !== 'number' ? `${foundField.label}` : undefined}
              onChange={(value, option) => onFieldChange(value, option, record)}
              allowClear
              showSearch
              filterOption={(input, option) =>
                (option?.children || '').toLowerCase().indexOf(input.toLowerCase()) >= 0
              }
            >
              {fields.map((field) => (
                <Select.OptGroup label={capitalize(field.type)}>
                  {field.fields.map((sub_field, i) => (
                    <Select.Option key={`${field.type}/${sub_field.id}/${sub_field.type}`} value={`${sub_field.id}`}>
                      {sub_field.label}
                    </Select.Option>
                  ))}
                </Select.OptGroup>
              ))}
            </Select>
          );
        },
      },
      {
        title: t('REPORT_TEMPLATES.FORMAT'),
        dataIndex: 'format',
        width: '50%',
        render: (text: string, record: IReportTemplateColumnField) => {
          const id = record.id;
          let found = null;

          if (id && typeof id == 'string') {
            const type = id.split('.')[0];
            const foundFields = fields.find((field) => field.type == type)?.fields;
            found = foundFields?.find((field) => field.id == id);
          }

          if (!found) {
            return null;
          }

          if (found.type == 'minutes') {
            return (
              <Select
                defaultValue={record && record.format ? `${record.format}` : ''}
                allowClear
                onChange={(value) => onChangeFormat(value, record, true, false)}
              >
                <Select.Option value="minutes">{t('GLOBAL.MINUTES')}</Select.Option>
                <Select.Option value="hours">{t('GLOBAL.HOURS')}</Select.Option>
              </Select>
            );
          }
          if (found.type == 'string' || found.type == 'text' || found.type == 'select') {
            return (
              <Select
                defaultValue={record && record.text_transform ? `${record.text_transform}` : ''}
                onChange={(value) => onChangeFormat(value, record, false, false)}
                allowClear
              >
                <Select.Option value="uppercase">{t('REPORT_TEMPLATES.UPPERCASE')}</Select.Option>
                <Select.Option value="lowercase">{t('REPORT_TEMPLATES.LOWERCASE')}</Select.Option>
                <Select.Option value="sentencecase">{t('REPORT_TEMPLATES.SENTENCECASE')}</Select.Option>
              </Select>
            );
          }
          if (found.type == 'attribute') {
            return (
              <Select
                defaultValue={record && record.attributeFieldId ? `${record.attributeFieldId}` : ''}
                onChange={(value) => onChangeFormat(value, record, false, true)}
                allowClear
              >
                {found.fields?.map((field) => {
                  return <Select.Option value={`${field.id}`}>{field.label}</Select.Option>;
                })}
              </Select>
            );
          }

          return null;
        },
      },
      {
        title: '',
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        width: '10%',
        render: (text: string, record: IReportTemplateColumnField) => (
          <button type="button" className="red" onClick={() => onRemoveColumnField(record)}>
            <i className="icon-delete" />
          </button>
        ),
      },
    ]);
  }, [fields, columnFields]);

  return { columns };
};
