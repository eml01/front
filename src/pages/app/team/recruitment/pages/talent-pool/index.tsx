import Icon from '@/components/icon/Icon';
import { TalentPoolEntry } from '@/pages/app/team/recruitment/types';
import {
  useAddToTalentPool,
  useAttachTalentPool,
  useRemoveFromTalentPool,
  useTalentPool,
} from '@/pages/app/team/recruitment/hooks/useTalentPool';
import { useDebouncedValue } from '@/pages/app/team/recruitment/hooks/useDebouncedValue';
import {
  CandidateAvatar,
  CandidateFilterValue,
  CandidateFilters,
  ConfirmDelete,
  EMPTY_CANDIDATE_FILTERS,
  EmptyState,
  InfoRow,
  SearchInput,
} from '@/pages/app/team/recruitment/components';
import { useApplicationProfile } from '@/pages/app/team/recruitment/hooks/useApplications';
import CandidateDrawer from '@/pages/app/team/recruitment/components/CandidateDrawer';
import colors from '@/styles/colors';
import { Alert, Button, Divider, Drawer, Pagination, Space, Spin, Timeline, message } from 'antd';
import moment from 'moment';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import AddToPoolModal from './AddToPoolModal';
import AttachToJobModal from './AttachToJobModal';
import TalentCard from './TalentCard';

const PER_PAGE = 15;

const TalentPoolPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const [selected, setSelected] = useState<TalentPoolEntry | null>(null);
  const [search, setSearch] = useState<string | undefined>();
  const [filters, setFilters] = useState<CandidateFilterValue>(EMPTY_CANDIDATE_FILTERS);
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [attachFor, setAttachFor] = useState<TalentPoolEntry | null>(null);
  const [openedAppId, setOpenedAppId] = useState<string | null>(null);

  // Clicking a card opens the full candidate drawer on the entry's original
  // application. Entries added by hand have no application: they fall back to
  // the pool-only side panel.
  const { data: profile } = useApplicationProfile(openedAppId ?? undefined);
  const openEntry = (entry: TalentPoolEntry) =>
    entry.originalApplicationId ? setOpenedAppId(entry.originalApplicationId) : setSelected(entry);

  const debouncedSearch = useDebouncedValue(search);
  const { data, isLoading, isError } = useTalentPool({
    search: debouncedSearch,
    employmentType: filters.employmentType,
    availabilityDays: filters.availabilityDays,
    availabilityParts: filters.availabilityParts,
    spokenLanguageIds: filters.spokenLanguageIds,
    page,
    perPage: PER_PAGE,
  });
  const entries = data?.entries ?? [];
  const meta = data?.meta;
  const add = useAddToTalentPool();
  const remove = useRemoveFromTalentPool();
  const attach = useAttachTalentPool();

  const doRemove = (candidateId: string) =>
    remove.mutate(candidateId, {
      onSuccess: () => setSelected(null),
      onError: () => message.error(t('TALENT_POOL.REMOVE_ERROR')),
    });

  const doAdd = (candidateId: string, notes?: string) =>
    add.mutate(
      { candidateId, notes },
      {
        onSuccess: () => setAddOpen(false),
        onError: () => message.error(t('TALENT_POOL.ADD_ERROR')),
      },
    );

  const doAttach = (candidateId: string, jobId: string, notes?: string) =>
    attach.mutate(
      { candidateId, jobId, notes },
      {
        onSuccess: () => {
          message.success(t('TALENT_POOL.ATTACHED'));
          setAttachFor(null);
        },
        onError: () => message.error(t('TALENT_POOL.ATTACH_ERROR')),
      },
    );

  return (
    <div className={className}>
      <div className="filters-bar">
        <SearchInput
          className="search-input"
          placeholder={t('TALENT_POOL.SEARCH_PLACEHOLDER')}
          onChange={(e) => {
            setSearch(e.target.value || undefined);
            setPage(1);
          }}
        />
        <CandidateFilters
          value={filters}
          onChange={(next) => {
            setFilters(next);
            setPage(1);
          }}
        />
        <Button className="add-button" type="primary" onClick={() => setAddOpen(true)}>
          + {t('TALENT_POOL.ADD')}
        </Button>
      </div>

      {isError && <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}

      {!isLoading && entries.length === 0 ? (
        <EmptyState
          icon={['fas', 'users']}
          title={t('EMPTY.TALENT_POOL.TITLE')}
          description={t('EMPTY.TALENT_POOL.DESC')}
        />
      ) : (
        <Spin spinning={isLoading}>
          <div className="pool-grid">
            {entries.map((entry) => (
              <TalentCard key={entry.id} entry={entry} onOpen={openEntry} onAttach={setAttachFor} onRemove={doRemove} />
            ))}
          </div>
          {(meta?.total ?? 0) > (meta?.perPage ?? PER_PAGE) && (
            <div className="pool-pagination">
              <Pagination
                current={page}
                pageSize={meta?.perPage ?? PER_PAGE}
                total={meta?.total ?? 0}
                onChange={setPage}
                showSizeChanger={false}
              />
            </div>
          )}
        </Spin>
      )}

      <Drawer
        className={className}
        visible={!!selected}
        onClose={() => setSelected(null)}
        width={460}
        title={
          selected ? (
            <Space>
              <CandidateAvatar name={selected.candidateName} />
              <span className="drawer-title">{selected.candidateName}</span>
            </Space>
          ) : null
        }
        footer={
          selected && (
            <Space>
              <Button type="primary" icon={<Icon icon={['fas', 'paperclip']} />} onClick={() => setAttachFor(selected)}>
                {t('TALENT_POOL.ATTACH_TO_JOB')}
              </Button>
              <ConfirmDelete okText={t('TALENT_POOL.REMOVE')} onConfirm={() => doRemove(selected.candidateId)}>
                <Button danger icon={<Icon icon={['fas', 'trash-can']} />}>
                  {t('TALENT_POOL.REMOVE')}
                </Button>
              </ConfirmDelete>
            </Space>
          )
        }
      >
        {selected && (
          <>
            <InfoRow label={t('TALENT_POOL.COL_ADDED_BY')} labelWidth={110}>
              {selected.addedByName}
            </InfoRow>
            <InfoRow label={t('TALENT_POOL.COL_ADDED')} labelWidth={110}>
              {moment(selected.createdAt).format('LL')}
            </InfoRow>
            <InfoRow label={t('TALENT_POOL.COL_NOTES')} labelWidth={110}>
              {selected.notes || '—'}
            </InfoRow>

            <Divider className="timeline-divider" orientation="left">
              {t('DRAWER.TABS.TIMELINE')}
            </Divider>
            <Timeline>
              <Timeline.Item color={colors.grey}>
                {t('TALENT_POOL.TITLE')}
                <div className="timeline-meta">{moment(selected.createdAt).format('LL')}</div>
              </Timeline.Item>
            </Timeline>
          </>
        )}
      </Drawer>

      <CandidateDrawer
        application={openedAppId ? profile ?? null : null}
        open={!!openedAppId}
        onClose={() => setOpenedAppId(null)}
        readOnly
      />

      <AddToPoolModal visible={addOpen} submitting={add.isLoading} onAdd={doAdd} onClose={() => setAddOpen(false)} />

      <AttachToJobModal
        visible={attachFor !== null}
        candidateName={attachFor?.candidateName ?? ''}
        submitting={attach.isLoading}
        onAttach={(jobId, notes) => attachFor && doAttach(attachFor.candidateId, jobId, notes)}
        onClose={() => setAttachFor(null)}
      />
    </div>
  );
};

const TalentPoolPageStyled = styled(TalentPoolPage)`
  .filters-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    flex-wrap: wrap;
  }

  .add-button {
    margin-left: auto;
  }

  .search-input {
    max-width: 320px;
  }

  .error-alert {
    margin-bottom: 12px;
  }

  /* Three columns of cards, per the design. */
  .pool-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 16px;
    align-items: start;
  }

  .pool-pagination {
    display: flex;
    justify-content: flex-end;
    margin-top: 16px;
  }

  .pool-table {
    .ant-table-row {
      cursor: pointer;
    }
  }

  .drawer-title {
    font-weight: 800;
    font-size: 16px;
  }

  .timeline-divider {
    margin: 20px 0 12px;
  }

  .timeline-meta {
    color: ${colors.grey};
    font-size: 11px;
  }

  .notes-text {
    color: ${colors.grey};
  }
`;

export default TalentPoolPageStyled;
