import Icon from '@/components/icon/Icon';
import React, { useMemo } from 'react';
import { Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { ConfirmDelete, IconAction } from '@/pages/app/team/recruitment/components';
import type { ColumnsType } from 'antd/es/table';
import type { JobTemplate } from '@/pages/app/team/recruitment/types';

type Params = {
  onUse: (tpl: JobTemplate) => void;
  onDuplicate: (tpl: JobTemplate) => void;
  onEdit: (tpl: JobTemplate) => void;
  onDelete: (tpl: JobTemplate) => void;
};

export const useJobTemplateColumns = ({ onUse, onDuplicate, onEdit, onDelete }: Params): ColumnsType<JobTemplate> => {
  const { t } = useTranslation('recruitment');
  return useMemo<ColumnsType<JobTemplate>>(
    () => [
      {
        title: t('SETTINGS.JOB_TEMPLATES.COL_NAME'),
        key: 'name',
        render: (_: unknown, tpl: JobTemplate) => (
          <span className="name-cell">
            {tpl.name} {tpl.isGlobal && <Tag>{t('SETTINGS.JOB_TEMPLATES.GLOBAL')}</Tag>}
          </span>
        ),
      },
      {
        title: t('SETTINGS.JOB_TEMPLATES.COL_JOBS'),
        key: 'jobs',
        render: (_: unknown, tpl: JobTemplate) => tpl.jobsCount ?? 0,
      },
      {
        title: t('SETTINGS.AUTOMATION.COL_ACTIVE'),
        key: 'active',
        render: (_: unknown, tpl: JobTemplate) =>
          tpl.isActive ? <Tag color="green">{t('COMMON.ACTIVE')}</Tag> : <Tag>{t('COMMON.INACTIVE')}</Tag>,
      },
      {
        title: '',
        key: 'actions',
        width: 150,
        render: (_: unknown, tpl: JobTemplate) => (
          <span className="row-actions">
            <IconAction
              title={t('SETTINGS.JOB_TEMPLATES.USE')}
              icon={<Icon icon={['fas', 'bolt']} />}
              onClick={() => onUse(tpl)}
            />
            <IconAction
              title={t('SETTINGS.JOB_TEMPLATES.DUPLICATE')}
              icon={<Icon icon={['far', 'copy']} />}
              onClick={() => onDuplicate(tpl)}
            />
            <IconAction title={t('COMMON.EDIT')} icon={<Icon icon={['far', 'pen-to-square']} />} onClick={() => onEdit(tpl)} />
            <ConfirmDelete onConfirm={() => onDelete(tpl)}>
              <IconAction title={t('COMMON.DELETE')} icon={<Icon icon={['fas', 'trash-can']} />} danger />
            </ConfirmDelete>
          </span>
        ),
      },
    ],
    [t, onUse, onDuplicate, onEdit, onDelete],
  );
};
