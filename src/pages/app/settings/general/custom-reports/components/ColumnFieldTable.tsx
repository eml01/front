import { Button, Table } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IReportTemplateColumnField, IReportTemplateField } from '@/types/report-template.model';
import { SortableContainer, SortableElement } from 'react-sortable-hoc';
import arrayMove from 'array-move';
import { SelectValue } from 'antd/es/select';
import { useCustomFieldTable } from '../hooks';

interface Props {
  fields: IReportTemplateField[];
  columnFields: IReportTemplateColumnField[];
  setColumnFields: React.Dispatch<React.SetStateAction<IReportTemplateColumnField[]>>;
}

const SortableElementItem = SortableElement((props: any) => <tr {...props} />);
const SortableContainerItem = SortableContainer((props: any) => <tbody {...props} />);

const ColumnFieldTable: React.FC<Props> = ({ fields, columnFields, setColumnFields }) => {
  const { t } = useTranslation();
  const [activeField, setActiveField] = useState<any | null>(null);

  const onFieldChange = (e: SelectValue, option: any, record: IReportTemplateColumnField) => {
    if (!option) {
      const found = columnFields.find((column_field) => column_field.id == record.id);
      if (found) {
        setColumnFields(
          columnFields.map((customField) => (customField.id !== found.id ? customField : { ...found, id: '' })),
        );
      }
      return;
    }

    const group = String(option.key).split('/')[0];
    const id = String(option.key).split('/')[1];
    const type = String(option.key).split('/')[2];
    const field = {
      group,
      id,
      type,
    };

    setActiveField(field);
    const found = columnFields.find((column_field) => column_field.id == record.id);
    setColumnFields(
      columnFields.map((columnField) =>
        columnField.id !== record.id
          ? columnField
          : {
              ...found,
              id,
            },
      ),
    );
  };

  const onChangeFormat = (value: SelectValue, record: IReportTemplateColumnField, time = false, attribute = false) => {
    const found = columnFields.find((column_field) => column_field.id == record.id);
    if (!value) {
      if (found) {
        setColumnFields(
          columnFields.map((customField) =>
            customField.id !== found.id ? customField : { ...found, text_transform: null },
          ),
        );
      }
      return;
    }

    if (found) {
      setColumnFields(
        columnFields.map((columnField) =>
          columnField.id !== record.id
            ? columnField
            : {
                ...found,
                text_transform: !time && !attribute ? (value as any) : null,
                attributeFieldId: attribute ? (value as any) : null,
                format: time ? (value as any) : null,
              },
        ),
      );
    }
  };

  const onAddField = () => {
    setColumnFields([
      ...columnFields,
      {
        id: columnFields.length + 1,
      } as any,
    ]);
  };

  const onRemoveColumnField = (field: IReportTemplateColumnField) => {
    setActiveField(null);
    setColumnFields(columnFields.filter((column_field) => column_field.id !== field.id));
  };

  const onSortEnd = ({ oldIndex, newIndex }: any) => {
    const oldFields = [...columnFields];
    const newFields: IReportTemplateColumnField[] = arrayMove(columnFields, oldIndex, newIndex);
    setColumnFields(newFields);
  };

  const DraggableContainer = (props: any) => (
    <SortableContainerItem useDragHandle helperClass="row-dragging" onSortEnd={onSortEnd} {...props} />
  );

  const DraggableBodyRow = ({ className, style, ...restProps }: any) => {
    const index = columnFields.findIndex((x) => x.id === restProps['data-row-key']);
    return <SortableElementItem index={index} {...restProps} />;
  };

  const { columns } = useCustomFieldTable(fields, columnFields, onRemoveColumnField, onFieldChange, onChangeFormat);

  return (
    <>
      <Button htmlType="button" type="dashed" style={{ marginBottom: 15 }} block onClick={onAddField}>
        {t('REPORT_TEMPLATES.ADD_FIELD')}
      </Button>
      <Table
        columns={columns}
        dataSource={columnFields}
        pagination={false}
        rowKey="id"
        components={{
          body: {
            wrapper: DraggableContainer,
            row: DraggableBodyRow,
          },
        }}
      />
    </>
  );
};

export default ColumnFieldTable;
