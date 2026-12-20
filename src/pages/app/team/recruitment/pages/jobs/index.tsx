import { Job, JobStatus, WorkMode } from '@/pages/app/team/recruitment/types';
import { ConfirmDelete, FilterSelect, Panel, SearchInput } from '@/pages/app/team/recruitment/components';
import {
  useBulkCloseJobs,
  useBulkDeleteJobs,
  useBulkPublishJobs,
  useCloseJob,
  useDeleteJob,
  useJobs,
  usePublishJob,
} from '@/pages/app/team/recruitment/hooks/useJobs';
import { useDebouncedValue } from '@/pages/app/team/recruitment/hooks/useDebouncedValue';
import { JobListParams } from '@/pages/app/team/recruitment/types/jobs';
import { apiErrorMessage, copyText } from '@/pages/app/team/recruitment/utils';
import { Alert, Button, Divider, Table, message } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import { useJobColumns } from './hooks/use-job-columns';
import { recruitmentTable } from '@/pages/app/team/recruitment/styles/table';
import rc from '@/pages/app/team/recruitment/styles/tokens';

const STATUSES: JobStatus[] = ['draft', 'published', 'closed', 'archived'];
const WORK_MODES: WorkMode[] = ['on_site', 'hybrid', 'remote'];
const PER_PAGE = 15;

const JobsPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const history = useHistory();
  const { url } = useRouteMatch();
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  const [search, setSearch] = useState<string | undefined>();
  const [status, setStatus] = useState<JobStatus | undefined>();
  const [workMode, setWorkMode] = useState<WorkMode | undefined>();
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search);
  const params: JobListParams = { search: debouncedSearch, status, workMode, page, perPage: PER_PAGE };
  const { data, isLoading, isError } = useJobs(params);
  const jobs = data?.jobs ?? [];
  const meta = data?.meta;

  const publish = usePublishJob();
  const close = useCloseJob();
  const remove = useDeleteJob();
  const bulkPublish = useBulkPublishJobs();
  const bulkClose = useBulkCloseJobs();
  const bulkDelete = useBulkDeleteJobs();

  const openCreate = () => history.push(`${url}/new`);
  const openEdit = (job: Job) => history.push(`${url}/${job.id}/edit`);

  const onActionError = (e: unknown) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));
  const publishJob = (job: Job) =>
    publish.mutate(job.id, { onSuccess: () => message.success(t('JOBS.PUBLISHED')), onError: onActionError });
  const closeJob = (job: Job) => close.mutate(job.id, { onError: onActionError });

  const resetPage = () => setPage(1);
  const clearSelection = () => setSelectedRowKeys([]);
  const runBulk = (m: {
    mutate: (ids: string[], opts?: { onSuccess?: (res: { count?: number }) => void; onError?: (e: unknown) => void }) => void;
  }) =>
    m.mutate(selectedRowKeys as string[], {
      onSuccess: (res) => {
        message.success(t('JOBS.BULK_RESULT', { n: res?.count ?? selectedRowKeys.length }));
        clearSelection();
      },
      onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
    });

  const fullUrl = (job: Job) =>
    job.publicUrl?.startsWith('http') ? job.publicUrl : `${window.location.origin}${job.publicUrl}`;

  const copyLink = async (job: Job) => {
    const ok = await copyText(fullUrl(job));
    ok ? message.success(t('COMMON.COPIED')) : message.error(t('COMMON.COPY_FAILED'));
  };

  const openLink = (job: Job) => window.open(fullUrl(job), '_blank', 'noopener');

  const columns = useJobColumns({
    onOpen: (job) => history.push(`${url}/${job.id}`),
    onPublish: publishJob,
    onClose: closeJob,
    onEdit: openEdit,
    onDelete: (job) => remove.mutate(job.id, { onError: onActionError }),
    onCopyLink: copyLink,
    onOpenLink: openLink,
  });

  return (
    <div className={className}>
      <div className="filters-bar">
        <SearchInput
          className="search-input"
          placeholder={t('JOBS.SEARCH_PLACEHOLDER')}
          onChange={(e) => {
            setSearch(e.target.value || undefined);
            resetPage();
          }}
        />
        <FilterSelect
          className="filter-select"
          allowClear
          value={status}
          placeholder={t('JOBS.FILTER_STATUS')}
          onChange={(v: JobStatus | undefined) => {
            setStatus(v);
            resetPage();
          }}
          options={STATUSES.map((s) => ({ value: s, label: t(`JOB_STATUS.${s.toUpperCase()}`) }))}
        />
        <FilterSelect
          className="filter-select"
          allowClear
          value={workMode}
          placeholder={t('JOBS.FILTER_WORK_MODE')}
          onChange={(v: WorkMode | undefined) => {
            setWorkMode(v);
            resetPage();
          }}
          options={WORK_MODES.map((w) => ({ value: w, label: t(`WORK_MODE.${w.toUpperCase()}`) }))}
        />
        <div className="filters-actions">
          {selectedRowKeys.length > 0 && (
            <>
              <Button loading={bulkPublish.isLoading} onClick={() => runBulk(bulkPublish)}>
                {t('JOBS.BULK_PUBLISH')}
              </Button>
              <Button loading={bulkClose.isLoading} onClick={() => runBulk(bulkClose)}>
                {t('JOBS.BULK_CLOSE')}
              </Button>
              <ConfirmDelete onConfirm={() => runBulk(bulkDelete)}>
                <Button danger loading={bulkDelete.isLoading}>
                  {t('JOBS.BULK_DELETE')}
                </Button>
              </ConfirmDelete>
              <Divider className="vertical-divider" type="vertical" />
            </>
          )}
          <Button type="primary" onClick={openCreate}>
            + {t('JOBS.NEW')}
          </Button>
        </div>
      </div>

      {isError && <Alert className="top-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}

      <Panel>
        <Table
          dataSource={jobs}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
          pagination={{
            current: page,
            pageSize: meta?.perPage ?? PER_PAGE,
            total: meta?.total ?? 0,
            onChange: setPage,
            showSizeChanger: false,
            hideOnSinglePage: true,
          }}
        />
      </Panel>
    </div>
  );
};

const JobsPageStyled = styled(JobsPage)`
  ${recruitmentTable}

  .filters-actions {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .vertical-divider {
    height: 24px;
  }

  .filters-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 14px;
    flex-wrap: wrap;
  }

  .search-input {
    width: 230px;
  }

  .filter-select {
    width: 170px;
  }

  .top-alert {
    margin-bottom: 12px;
  }

  .job-cell {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .job-title {
    font-size: 14px;
    font-weight: 600;
    color: ${rc.text};
    line-height: 1.25;
  }

  .job-facts {
    font-size: 12px;
    color: ${rc.textMuted};
    line-height: 1.25;
  }

  .link-actions {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .row-actions {
    display: flex;
    gap: 2px;
  }
`;

export default JobsPageStyled;
