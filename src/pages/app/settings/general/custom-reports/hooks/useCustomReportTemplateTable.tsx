import React, { useMemo } from 'react';
import colors from '@/styles/colors';
import TableRowActions from '../components/TableRowActions';
import { useTranslation } from 'react-i18next';
import { MenuOutlined } from '@ant-design/icons';
import { AlignType } from '@/types/alignType.model';
import { SortableHandle } from 'react-sortable-hoc';
import { IReportTemplateColumn, IReportTemplateField } from '@/types/report-template.model';

const DragHandle = SortableHandle(() => <MenuOutlined style={{ cursor: 'pointer', color: '#999' }} />);

export const useCustomReportTemplateTable = (
  fields: IReportTemplateField[],
  onChangeActiveColumn: (column: IReportTemplateColumn) => void,
  onDeleteColumn: (column: IReportTemplateColumn) => void,
) => {
  const { t } = useTranslation();

  const columns = useMemo<any[]>(
    () => [
      {
        title: '',
        dataIndex: 'sort',
        width: 30,
        className: 'drag-visible',
        render: () => <DragHandle />,
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'title',
        sorter: (a: IReportTemplateColumn, b: IReportTemplateColumn) => a.title?.localeCompare(b.title),
      },
      {
        title: t('REPORT_TEMPLATES.FIELDS'),
        dataIndex: 'fields',
        render: (text: string, record: IReportTemplateColumn) => {
          if (!record.fields) {
            return null;
          }

          return (
            <div style={{ display: 'flex' }}>
              {record.fields.map((field) => {
                const type = field.id && typeof field.id !== 'number' && field.id.split('.')[0];
                const found = fields.find((field) => field.type == type)?.fields.find((f) => f.id == field.id);
                const attributeId = record.fields?.find((field) => field.attributeFieldId !== null)?.attributeFieldId;
                const attributes = fields.find((field) => field.type == 'attributes');
                const attributesList = attributes ? attributes.fields : [];
                const attribute = attributesList.find((attribute) => attribute.id == found?.id) || null;
                const attr = attribute?.fields?.find((attribute) => attribute.id == attributeId);

                return (
                  <>
                    {found && (
                      <div
                        style={{
                          marginRight: 5,
                          backgroundColor: colors.greenLight,
                          padding: '2px 10px',
                          borderRadius: 50,
                        }}
                      >
                        <span>
                          {found.label} {attributeId ? `(${attr?.label})` : null}
                        </span>
                      </div>
                    )}
                  </>
                );
              })}
            </div>
          );
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: IReportTemplateColumn) => (
          <TableRowActions onEdit={() => onChangeActiveColumn(record)} onDelete={() => onDeleteColumn(record)} />
        ),
        width: '30%',
      },
    ],
    [fields, onChangeActiveColumn, onDeleteColumn, t],
  );

  return { columns };
};
