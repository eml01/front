import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';
import { Alert, Button, Card, Form, Input, InputNumber, Popconfirm, Select, Switch } from 'antd';
import React, { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { SortableContainer, SortableElement, SortableHandle } from 'react-sortable-hoc';
import styled from 'styled-components';

type ChecklistDrawerItemsProps = {
  name: string | string[];
  label: string;
  className?: string;
};

const DragHandle = SortableHandle(() => <Icon icon={['fas', 'bars']} size={'lg'} cursor={'grab'} />);
const SortableList = SortableContainer(
  ({
    fields,
    name,
    onRemove,
    onAdd,
    onSortEnd,
    t,
  }: {
    fields: any[];
    name: string | string[];
    onRemove: (index: number) => void;
    onAdd: () => void;
    onSortEnd: (params: { oldIndex: number; newIndex: number }) => void;
    t: (key: string) => string;
  }) => (
    <div>
      {fields.map((field, index) => (
        <SortableItem key={field.key} index={index} field={field} name={name} onRemove={onRemove} t={t} />
      ))}
      <Button block size="large" type="dashed" onClick={onAdd} icon={<Icon icon={['fas', 'plus']} size={'xs'} />}>
        {t('settings.checklists.add-task')}
      </Button>
    </div>
  ),
);
const SortableItem = SortableElement(
  ({
    field,
    name,
    onRemove,
    t,
  }: {
    field: any;
    name: string | string[];
    index: number;
    onRemove: (index: number) => void;
    t: (key: string) => string;
  }) => {
    const typePath = Array.isArray(name) ? [...name, field.name, 'type'] : [name, field.name, 'type'];
    const typeValue = Form.useWatch(typePath);

    return (
      <Card size="small" style={{ marginBottom: 16, zIndex: 99999 }} bodyStyle={{ padding: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between' }}>
            <DragHandle />
            <Popconfirm
              title={t('settings.checklists.remove-task-confirmation')}
              okText={t('GLOBAL.YES')}
              cancelText={t('GLOBAL.NO')}
              onConfirm={() => onRemove(field.name)}
            >
              <Icon icon={['fas', 'circle-minus']} color={colors.red} cursor={'pointer'} size={'lg'} />
            </Popconfirm>
          </div>
          <div style={{ flex: 1 }}>
            <Form.Item
              name={[field.name, 'label']}
              rules={[{ required: true, message: t('settings.checklists.label-required') }]}
              style={{ marginBottom: 12 }}
            >
              <Input placeholder={t('GLOBAL.NAME')} size="large" />
            </Form.Item>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <Form.Item
                initialValue="TEXT"
                name={[field.name, 'type']}
                style={{ marginBottom: 12, flex: 1 }}
                rules={[{ required: true, message: t('settings.checklists.type-required') }]}
              >
                <Select size="large" placeholder={t('settings.checklists.type')}>
                  <Select.Option value="BOOLEAN">{t('settings.checklists.true-false')}</Select.Option>
                  <Select.Option value="YES_NO">{t('settings.checklists.yes-no')}</Select.Option>
                  <Select.Option value="NUMERIC">{t('settings.checklists.number')}</Select.Option>
                  <Select.Option value="PHOTO">{t('settings.checklists.photo')}</Select.Option>
                  <Select.Option value="TEXT">{t('settings.checklists.text')}</Select.Option>
                </Select>
              </Form.Item>
              {typeValue === 'NUMERIC' && (
                <>
                  <Form.Item name={[field.name, 'meta', 'min']} style={{ marginBottom: 12, width: '90px' }}>
                    <InputNumber placeholder={t('settings.checklists.min')} size="large" style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item name={[field.name, 'meta', 'max']} style={{ marginBottom: 12, width: '90px' }}>
                    <InputNumber placeholder={t('settings.checklists.max')} size="large" style={{ width: '100%' }} />
                  </Form.Item>
                </>
              )}
              {typeValue === 'TEXT' && (
                <Form.Item name={[field.name, 'meta', 'max_length']} style={{ marginBottom: 12, width: '140px' }}>
                  <InputNumber
                    placeholder={t('settings.checklists.max-length')}
                    size="large"
                    style={{ width: '100%' }}
                    min={1}
                  />
                </Form.Item>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <span>{t('general.required')}</span>
              <Form.Item name={[field.name, 'isRequired']} valuePropName="checked" style={{ marginBottom: 0 }}>
                <Switch />
              </Form.Item>
            </div>
            {typeValue === 'PHOTO' && (
              <Alert
                type="warning"
                showIcon
                message={t('settings.checklists.photo-pos-warning')}
                style={{ marginBottom: 12 }}
              />
            )}
          </div>
        </div>
      </Card>
    );
  },
);

const ChecklistDrawerItems: FC<ChecklistDrawerItemsProps> = ({ label, name, className }) => {
  const { t } = useTranslation();
  const form = Form.useFormInstance();

  return (
    <Form.Item label={label} className={className}>
      <Form.List name={name}>
        {(fields, { add, remove, move }) => {
          const recalculatePositions = () => {
            setTimeout(() => {
              const items = form.getFieldValue(name) || [];
              const updatedItems = items.map((item: any, index: number) => ({
                ...item,
                position: index,
              }));
              if (Array.isArray(name)) {
                const nestedValue: any = {};
                let current = nestedValue;
                for (let i = 0; i < name.length - 1; i++) {
                  current[name[i]] = {};
                  current = current[name[i]];
                }
                current[name[name.length - 1]] = updatedItems;
                form.setFieldsValue(nestedValue);
              } else {
                form.setFieldsValue({ [name]: updatedItems });
              }
            }, 0);
          };

          const onSortEnd = ({ oldIndex, newIndex }: { oldIndex: number; newIndex: number }) => {
            if (oldIndex !== newIndex) {
              move(oldIndex, newIndex);
              recalculatePositions();
            }
          };

          const onRemove = (index: number) => {
            remove(index);
            recalculatePositions();
          };

          return (
            <SortableList
              t={t}
              name={name}
              fields={fields}
              useDragHandle
              onSortEnd={onSortEnd}
              onRemove={onRemove}
              onAdd={() => add({ label: '', type: 'TEXT', isRequired: false, position: fields.length })}
            />
          );
        }}
      </Form.List>
    </Form.Item>
  );
};

const ChecklistDrawerItemsStyled = styled(ChecklistDrawerItems)``;

export default ChecklistDrawerItemsStyled;
