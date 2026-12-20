import { Application, ApplicationSource } from '@/pages/app/team/recruitment/types';
import {
  useApplicationProfile,
  useApplications,
  useCreateApplication,
} from '@/pages/app/team/recruitment/hooks/useApplications';
import { useDebouncedValue } from '@/pages/app/team/recruitment/hooks/useDebouncedValue';
import { usePipelines } from '@/pages/app/team/recruitment/hooks/usePipelines';
import { useJobs } from '@/pages/app/team/recruitment/hooks/useJobs';
import {
  CandidateDrawer,
  CandidateFilterValue,
  CandidateFilters,
  EMPTY_CANDIDATE_FILTERS,
  FilterRadioGroup,
  FilterSelect,
  Panel,
  SearchInput,
} from '@/pages/app/team/recruitment/components';
import { recruitmentTable } from '@/pages/app/team/recruitment/styles/table';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import { ArchiveFilter } from '@/pages/app/team/recruitment/types/applications';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { Alert, Button, DatePicker, Table, message } from 'antd';
import moment from 'moment';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import AddCandidateModal from './AddCandidateModal';
import { useCandidateColumns } from './hooks/use-candidate-columns';

const PER_PAGE = 15;
const DATE_FMT = 'YYYY-MM-DD';

const SOURCE_FILTER_OPTIONS: ApplicationSource[] = ['careers_page', 'qr_code', 'talent_pool', 'manual'];

const CandidatesPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | undefined>();

  const [search, setSearch] = useState<string | undefined>();
  const [jobId, setJobId] = useState<string | undefined>();
  const [stageId, setStageId] = useState<string | undefined>();
  const [source, setSource] = useState<ApplicationSource | undefined>();
  const [appliedFrom, setAppliedFrom] = useState<string | undefined>();
  const [appliedTo, setAppliedTo] = useState<string | undefined>();
  const [archived, setArchived] = useState<ArchiveFilter>('active');
  // What the candidate can do rather than where they are in the process:
  // availability, languages, contract.
  const [profileFilters, setProfileFilters] = useState<CandidateFilterValue>(EMPTY_CANDIDATE_FILTERS);
  const [page, setPage] = useState(1);

  const resetPage = () => setPage(1);

  const { data: jobsData, isError: jobsError } = useJobs({ perPage: 100 });
  const jobs = jobsData?.jobs ?? [];

  useEffect(() => {
    if (jobsError) {
      message.error(t('COMMON.LOAD_ERROR'));
    }
  }, [jobsError, t]);

  const debouncedSearch = useDebouncedValue(search);
  const { data, isLoading, isError } = useApplications({
    search: debouncedSearch,
    jobId,
    pipelineStageId: stageId,
    source,
    appliedFrom,
    appliedTo,
    archived,
    employmentType: profileFilters.employmentType,
    availabilityDays: profileFilters.availabilityDays,
    availabilityParts: profileFilters.availabilityParts,
    spokenLanguageIds: profileFilters.spokenLanguageIds,
    page,
    perPage: PER_PAGE,
  });
  const applications = data?.applications ?? [];
  const navIdx = applications.findIndex((a) => a.id === selectedApplicationId);
  const meta = data?.meta;

  const { data: pipelines } = usePipelines();
  const stageOptions = useMemo(() => {
    const seen = new Map<string, string>();
    (pipelines ?? []).forEach((p) => p.stages.forEach((s) => seen.set(s.id, s.name)));
    return Array.from(seen, ([value, label]) => ({ value, label }));
  }, [pipelines]);

  const { data: profile, isError: profileError } = useApplicationProfile(
    drawerOpen ? selectedApplicationId : undefined,
  );

  useEffect(() => {
    if (profileError) {
      message.error(t('COMMON.LOAD_ERROR'));
      setDrawerOpen(false);
    }
  }, [profileError, t]);

  const openApplication = (application: Application) => {
    setSelectedApplicationId(application.id);
    setDrawerOpen(true);
  };

  // Candidates who never used the careers page: an emailed CV, someone met at
  // a job fair. Entered here, they follow the same pipeline as everyone else.
  const createApplication = useCreateApplication();
  const addCandidate = (payload: Parameters<typeof createApplication.mutate>[0]) =>
    createApplication.mutate(payload, {
      onSuccess: () => {
        setAddOpen(false);
        message.success(t('CANDIDATES.ADD_SUCCESS'));
      },
      onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
    });

  const columns = useCandidateColumns();

  return (
    <div className={className}>
      <div className="filter-bar">
        <SearchInput
          className="search-input"
          placeholder={t('CANDIDATES.SEARCH_PLACEHOLDER')}
          onChange={(e) => {
            setSearch(e.target.value || undefined);
            resetPage();
          }}
        />
        <FilterSelect
          className="job-select"
          allowClear
          showSearch
          optionFilterProp="label"
          value={jobId}
          placeholder={t('CANDIDATES.FILTER_JOB')}
          onChange={(v: string | undefined) => {
            setJobId(v);
            resetPage();
          }}
          options={jobs.map((j) => ({ value: j.id, label: j.title }))}
        />
        <FilterSelect
          className="filter-select"
          allowClear
          value={stageId}
          placeholder={t('CANDIDATES.FILTER_STAGE')}
          onChange={(v: string | undefined) => {
            setStageId(v);
            resetPage();
          }}
          options={stageOptions}
        />
        <FilterSelect
          className="filter-select"
          allowClear
          value={source}
          placeholder={t('CANDIDATES.FILTER_SOURCE')}
          onChange={(v: ApplicationSource | undefined) => {
            setSource(v);
            resetPage();
          }}
          options={SOURCE_FILTER_OPTIONS.map((s) => ({ value: s, label: t(`SOURCES.${s.toUpperCase()}`) }))}
        />
        <CandidateFilters
          value={profileFilters}
          onChange={(next) => {
            setProfileFilters(next);
            resetPage();
          }}
        />
        <DatePicker.RangePicker
          className="range-picker"
          onChange={(range) => {
            setAppliedFrom(range?.[0] ? range[0].format(DATE_FMT) : undefined);
            setAppliedTo(range?.[1] ? range[1].format(DATE_FMT) : undefined);
            resetPage();
          }}
        />
        <Button className="add-candidate" type="primary" onClick={() => setAddOpen(true)}>
          {t('CANDIDATES.ADD')}
        </Button>
        <FilterRadioGroup
          value={archived}
          onChange={(e) => {
            setArchived(e.target.value);
            resetPage();
          }}
          options={[
            { label: t('ARCHIVE.FILTER_ACTIVE'), value: 'active' },
            { label: t('ARCHIVE.FILTER_ARCHIVED'), value: 'archived' },
            { label: t('ARCHIVE.FILTER_ALL'), value: 'all' },
          ]}
        />
      </div>

      {isError && <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}

      <Panel>
        <Table
          dataSource={applications}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={{
            current: page,
            pageSize: meta?.perPage ?? PER_PAGE,
            total: meta?.total ?? 0,
            onChange: setPage,
            showSizeChanger: false,
            hideOnSinglePage: true,
          }}
          rowClassName={(application) =>
            application.id === selectedApplicationId && drawerOpen ? 'candidate-row is-selected' : 'candidate-row'
          }
          onRow={(application) => ({
            onClick: () => openApplication(application),
            style: { cursor: 'pointer', opacity: application.archivedAt ? 0.55 : undefined },
          })}
        />
      </Panel>

      <AddCandidateModal
        visible={addOpen}
        submitting={createApplication.isLoading}
        onCreate={addCandidate}
        onClose={() => setAddOpen(false)}
      />

      <CandidateDrawer
        application={profile ?? null}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        nav={{
          label: t('DRAWER.NAV_POSITION', { current: Math.max(navIdx + 1, 1), total: applications.length }),
          onPrev: navIdx > 0 ? () => setSelectedApplicationId(applications[navIdx - 1].id) : undefined,
          onNext:
            navIdx >= 0 && navIdx < applications.length - 1
              ? () => setSelectedApplicationId(applications[navIdx + 1].id)
              : undefined,
        }}
      />
    </div>
  );
};

const CandidatesPageStyled = styled(CandidatesPage)`
  .filter-bar {
    display: flex;
    gap: 8px;
    margin-bottom: 14px;
    flex-wrap: wrap;
  }

  .search-input {
    width: 230px;
  }

  .add-candidate {
    height: 36px;
    border-radius: ${rc.radiusSm}px;
    background: ${rc.teal};
    border-color: ${rc.teal};
    font-weight: 600;
    margin-left: auto;
  }

  /* Full-width controls stack cleanly; at 170px they leave a ragged half
     column on a phone. */
  @media (max-width: 900px) {
    .search-input,
    .job-select,
    .filter-select,
    .range-picker {
      width: 100%;
    }

    .filter-bar {
      gap: 6px;
    }
  }

  .job-select {
    width: 190px;
  }

  .filter-select {
    width: 170px;
  }

  .range-picker {
    height: 36px;
    border-radius: ${rc.radiusSm}px;
    background: ${rc.surface};
  }

  .error-alert {
    margin-bottom: 12px;
  }

  ${recruitmentTable}

  /* The selected row carries the same green accent bar the module rail uses for
     its active item, so the table shows which record the panel describes. */
  .candidate-row {
    &.is-selected > td {
      background: ${rc.tint};
    }

    &.is-selected > td:first-child {
      box-shadow: inset 3px 0 0 0 ${rc.green};
    }
  }

  .candidate-cell {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .applied-cell {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .applied-attachments {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .applied-attachment {
    display: inline-flex;
    color: #98a2b3;
    font-size: 12px;
  }

  .candidate-identity {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .candidate-name {
    font-size: 14px;
    font-weight: 600;
    color: ${rc.text};
    line-height: 1.25;
  }

  .candidate-sub {
    font-size: 12px;
    color: ${rc.textMuted};
    line-height: 1.25;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

export default CandidatesPageStyled;
