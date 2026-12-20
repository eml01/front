import Icon from '@/components/icon/Icon';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import moment from 'moment';
import type { ColumnsType } from 'antd/es/table';
import { Job } from '@/pages/app/team/recruitment/types';
import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import { ConfirmAction, ConfirmDelete, IconAction, JobStatusTag } from '@/pages/app/team/recruitment/components';

type Params = {
  onOpen: (job: Job) => void;
  onPublish: (job: Job) => void;
  onClose: (job: Job) => void;
  onEdit: (job: Job) => void;
  onDelete: (job: Job) => void;
  onCopyLink: (job: Job) => void;
  onOpenLink: (job: Job) => void;
};

export const useJobColumns = ({
  onOpen,
  onPublish,
  onClose,
  onEdit,
  onDelete,
  onCopyLink,
  onOpenLink,
}: Params): ColumnsType<Job> => {
  const { t } = useTranslation('recruitment');
  return useMemo<ColumnsType<Job>>(
    () => [
      {
        title: t('JOBS.COL_TITLE'),
        key: 'title',
        render: (_: unknown, job: Job) => {
          // Title over a quieter line of the job's own facts, as in the design.
          const facts = [
            ...(job.employmentTypes ?? []).map((type) => t(`EMPLOYMENT_TYPE.${type.toUpperCase()}`, type)),
            CONTENT_LANGUAGES.find((l) => l.id === job.languageId)?.label,
          ].filter(Boolean);
          return (
            <a className="job-cell" onClick={() => onOpen(job)}>
              <span className="job-title">{job.title}</span>
              {facts.length > 0 && <span className="job-facts">{facts.join(' · ')}</span>}
            </a>
          );
        },
      },
      {
        title: t('JOBS.COL_STATUS'),
        key: 'status',
        render: (_: unknown, job: Job) => <JobStatusTag status={job.status} />,
      },
      {
        title: t('JOBS.COL_LANGUAGE'),
        key: 'language',
        render: (_: unknown, job: Job) => CONTENT_LANGUAGES.find((l) => l.id === job.languageId)?.label ?? '—',
      },
      {
        title: t('JOBS.COL_APPLICATIONS'),
        key: 'applications',
        render: (_: unknown, job: Job) => job.applicationsCount,
      },
      {
        title: t('JOBS.COL_PUBLIC_LINK'),
        key: 'publicLink',
        render: (_: unknown, job: Job) =>
          job.publicUrl ? (
            <span className="link-actions">
              <IconAction title={t('COMMON.COPY_LINK')} icon={<Icon icon={['far', 'copy']} />} onClick={() => onCopyLink(job)} />
              <IconAction title={t('COMMON.OPEN_IN_NEW_TAB')} icon={<Icon icon={['fas', 'arrow-up-right-from-square']} />} onClick={() => onOpenLink(job)} />
            </span>
          ) : (
            '—'
          ),
      },
      {
        title: t('JOBS.COL_PUBLISHED'),
        key: 'published',
        render: (_: unknown, job: Job) => (job.publishedAt ? moment(job.publishedAt).format('DD MMM') : '—'),
      },
      {
        title: t('COMMON.ACTIONS'),
        key: 'actions',
        render: (_: unknown, job: Job) => (
          <span className="row-actions">
            {job.status !== 'published' && (
              <ConfirmAction
                title={t('JOBS.PUBLISH_CONFIRM')}
                okText={t('JOBS.PUBLISH')}
                onConfirm={() => onPublish(job)}
              >
                <IconAction title={t('JOBS.PUBLISH')} icon={<Icon icon={['fas', 'circle-check']} />} />
              </ConfirmAction>
            )}
            {job.status === 'published' && (
              <ConfirmAction title={t('JOBS.CLOSE_CONFIRM')} okText={t('JOBS.CLOSE')} onConfirm={() => onClose(job)}>
                <IconAction title={t('JOBS.CLOSE')} icon={<Icon icon={['fas', 'ban']} />} />
              </ConfirmAction>
            )}
            <IconAction title={t('JOBS.EDIT')} icon={<Icon icon={['far', 'pen-to-square']} />} onClick={() => onEdit(job)} />
            <ConfirmDelete onConfirm={() => onDelete(job)}>
              <IconAction title={t('COMMON.DELETE')} icon={<Icon icon={['fas', 'trash-can']} />} danger />
            </ConfirmDelete>
          </span>
        ),
      },
    ],
    [t, onOpen, onPublish, onClose, onEdit, onDelete, onCopyLink, onOpenLink],
  );
};
