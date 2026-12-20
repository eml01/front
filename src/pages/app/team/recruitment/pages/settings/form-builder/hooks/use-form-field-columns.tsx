import Icon from '@/components/icon/Icon';
import React, { useMemo } from 'react';
import { Switch } from 'antd';
import { useTranslation } from 'react-i18next';
import { SortableHandle } from 'react-sortable-hoc';
import { ConfirmDelete, IconAction } from '@/pages/app/team/recruitment/components';
import type { ColumnsType } from 'antd/es/table';
import type { FormField } from '@/pages/app/team/recruitment/types';

const DragHandle = SortableHandle(() => <Icon icon={['fas', 'bars']} className="drag-handle" />);

type Params = {
  isVirtualDefault: (f: FormField) => boolean;
  labelOf: (f: FormField) => string;
  onToggle: (field: FormField, key: 'isRequired' | 'isVisible', value: boolean) => void;
  onTranslate: (field: FormField) => void;
  onEdit: (field: FormField) => void;
  onDelete: (field: FormField) => void;
};

export const useFormFieldColumns = ({
  isVirtualDefault,
  labelOf,
  onToggle,
  onTranslate,
  onEdit,
  onDelete,
}: Params): ColumnsType<FormField> => {
  const { t } = useTranslation('recruitment');
  return useMemo<ColumnsType<FormField>>(
    () => [
      {
        // The drag handle gets its own narrow column so the labels start
        // exactly under the "Field" header instead of being pushed right.
        title: '',
        key: 'drag',
        width: 36,
        render: (_: unknown, f: FormField) => (isVirtualDefault(f) ? null : <DragHandle />),
      },
      {
        title: t('SETTINGS.FORM_BUILDER.COL_FIELD'),
        key: 'label',
        render: (_: unknown, f: FormField) => <span className="field-label">{labelOf(f)}</span>,
      },
      {
        title: t('SETTINGS.FORM_BUILDER.COL_TYPE'),
        dataIndex: 'type',
        key: 'type',
        render: (type: string) => t(`FORM_FIELD_TYPE.${type.toUpperCase()}`, type),
      },
      {
        title: t('SETTINGS.FORM_BUILDER.COL_REQUIRED'),
        key: 'isRequired',
        render: (_: unknown, f: FormField) => (
          <Switch
            checked={f.isRequired}
            disabled={isVirtualDefault(f)}
            onChange={(v) => onToggle(f, 'isRequired', v)}
          />
        ),
      },
      {
        title: t('SETTINGS.FORM_BUILDER.COL_VISIBLE'),
        key: 'isVisible',
        render: (_: unknown, f: FormField) => (
          <Switch checked={f.isVisible} onChange={(v) => onToggle(f, 'isVisible', v)} />
        ),
      },
      {
        title: '',
        key: 'actions',
        width: 90,
        render: (_: unknown, f: FormField) => (
          <span className="row-actions">
            <IconAction
              title={t('SETTINGS.FORM_BUILDER.TRANSLATIONS')}
              icon={<Icon icon={['fas', 'globe']} />}
              disabled={isVirtualDefault(f)}
              onClick={() => onTranslate(f)}
            />
            <IconAction
              title={t('COMMON.EDIT')}
              icon={<Icon icon={['far', 'pen-to-square']} />}
              disabled={isVirtualDefault(f)}
              onClick={() => onEdit(f)}
            />
            {isVirtualDefault(f) ? (
              <IconAction title={t('COMMON.DELETE')} icon={<Icon icon={['fas', 'trash-can']} />} danger disabled />
            ) : (
              <ConfirmDelete onConfirm={() => onDelete(f)}>
                <IconAction title={t('COMMON.DELETE')} icon={<Icon icon={['fas', 'trash-can']} />} danger />
              </ConfirmDelete>
            )}
          </span>
        ),
      },
    ],
    [t, isVirtualDefault, labelOf, onToggle, onTranslate, onEdit, onDelete],
  );
};
