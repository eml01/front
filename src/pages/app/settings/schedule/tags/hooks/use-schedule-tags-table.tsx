import React, { useMemo } from 'react';
import colors from '@/styles/colors';
import Icon from '@/components/icon/Icon';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';
import { useDeleteTag, useRefetchTags } from '../hooks';
import { Button, message, Modal, Popconfirm } from 'antd';
import { V4TagsResponse } from '@/pages/app/components/types';

export const useScheduleTagsTable = (onEdit: (tag: V4TagsResponse) => void) => {
  const { t } = useTranslation();
  const refetch = useRefetchTags();
  const { deleteTag } = useDeleteTag(
    () => {
      message.success(t('tags.success-delete'));
      refetch();
    },
    (error, tagId) => onConfirmDelete(tagId),
  );

  const onConfirmDelete = (tagId: string) => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('GLOBAL.WARNING'),
      content: t('tags.force-delete-confirmation'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.VALIDATE'),
      okType: 'danger',
      okButtonProps: { type: 'primary' },
      onOk: () => deleteTag({ tagId, force: true }),
    });
  };

  const columns = useMemo(
    () => [
      {
        title: 'ID',
        dataIndex: 'id',
        sorter: (a: any, b: any) => a.id?.localeCompare(b.id),
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'label',
        sorter: (a: any, b: any) => a.label?.localeCompare(b.label),
      },
      {
        title: t('tags.slug'),
        dataIndex: 'slug',
        sorter: (a: any, b: any) => a.slug?.localeCompare(b.slug),
      },
      {
        title: t('GLOBAL.COLOR'),
        dataIndex: 'color',
        render: (text: string, record: V4TagsResponse) => (
          <span
            style={{ background: record.color, display: 'block', height: '20px', width: '20px', borderRadius: '50%' }}
          />
        ),
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: V4TagsResponse) => (
          <>
            <Button type={'text'} onClick={() => onEdit(record)}>
              <Icon icon={['far', 'pen-to-square']} color={colors.green} />
            </Button>
            <Popconfirm
              title={t('tags.delete-confirmation')}
              okText={t('GLOBAL.YES')}
              cancelText={t('GLOBAL.NO')}
              onConfirm={() => deleteTag({ tagId: record.id })}
            >
              <Button type={'text'}>
                <Icon icon={['fas', 'trash-can']} color={colors.red} />
              </Button>
            </Popconfirm>
          </>
        ),
      },
    ],
    [],
  );

  return { columns };
};
