import Icon from '@/components/icon/Icon';
import { Application } from '@/pages/app/team/recruitment/types';
import { ArchiveFilter } from '@/pages/app/team/recruitment/types/applications';
import { useApplicationProfile, useApplications } from '@/pages/app/team/recruitment/hooks/useApplications';
import { useCloseJob, useDeleteJob, useJob, usePublishJob, useUpdateJob } from '@/pages/app/team/recruitment/hooks/useJobs';
import { useInterviewers } from '@/pages/app/team/recruitment/hooks/useInterviews';
import { apiErrorMessage, copyText } from '@/pages/app/team/recruitment/utils';
import {
  CandidateDrawer,
  ConfirmDelete,
  EmptyState,
  FilterRadioGroup,
  IconAction,
  JobStatusTag,
  Panel,
  QrPreview,
} from '@/pages/app/team/recruitment/components';
import { useJobDocumentFetcher } from '@/pages/app/team/recruitment/hooks/useJobs';
import { useQrFetcher } from '@/pages/app/team/recruitment/hooks/useCapturePoints';
import { JobDocumentFormat } from '@/pages/app/team/recruitment/types/jobs';
import { saveBlob } from '@/utils';
import { Alert, Button, Checkbox, Space, Spin, Table, Tag, message } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import colors from '@/styles/colors';
import JobContentSections from '@/pages/app/team/recruitment/components/JobContent';
import { hasJobContent } from '@/pages/app/team/recruitment/utils/jobContent';
import { useApplicantColumns } from './hooks/use-applicant-columns';

const DOCUMENT_ROWS: { format: JobDocumentFormat; nameKey: string; hintKey: string }[] = [
  { format: 'poster', nameKey: 'JOBS.DOWNLOADS.POSTER', hintKey: 'JOBS.DOWNLOADS.POSTER_HINT' },
  { format: 'ad', nameKey: 'JOBS.DOWNLOADS.FULL', hintKey: 'JOBS.DOWNLOADS.FULL_HINT' },
];

const JobDetailPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const history = useHistory();
  const { url } = useRouteMatch();
  const { jobId } = useParams<{ jobId: string }>();

  const [archived, setArchived] = useState<ArchiveFilter>('active');
  const [downloading, setDownloading] = useState<JobDocumentFormat | null>(null);
  const { data: job, isLoading: jobLoading, isError: jobError } = useJob(jobId);
  const { data: appData, isLoading: appsLoading } = useApplications({ jobId, archived, perPage: 100 });
  const applications = appData?.applications ?? [];
  const navIdx = applications.findIndex((a) => a.id === selectedApplicationId);

  const fetchQr = useQrFetcher();
  const fetchDocument = useJobDocumentFetcher();
  const qrId = job?.qrCode?.id ?? '';
  const qrFetch = useCallback((format: 'svg' | 'png') => fetchQr(qrId, format), [fetchQr, qrId]);

  const publish = usePublishJob();
  const close = useCloseJob();
  const remove = useDeleteJob();
  const update = useUpdateJob();
  const { data: interviewers } = useInterviewers();
  const onActionError = (e: unknown) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));
  const toggleResponsible = (userId: string, checked: boolean) => {
    const current = job?.notifyUserIds ?? [];
    const next = checked ? [...current, userId] : current.filter((id) => id !== userId);
    update.mutate(
      { id: jobId, payload: { notifyUserIds: next.map(Number) } },
      { onSuccess: () => message.success(t('JOBS.NOTIFY.SAVED')), onError: onActionError },
    );
  };
  const publishJob = () =>
    publish.mutate(jobId, { onSuccess: () => message.success(t('JOBS.PUBLISHED')), onError: onActionError });
  const closeJob = () => close.mutate(jobId, { onError: onActionError });
  const deleteJob = () =>
    remove.mutate(jobId, { onSuccess: () => history.push(url.slice(0, url.lastIndexOf('/'))), onError: onActionError });

  const [contentLang, setContentLang] = useState<string | undefined>();
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data: profile, isError: profileError } = useApplicationProfile(
    drawerOpen ? selectedApplicationId : undefined,
  );

  useEffect(() => {
    if (profileError) {
      message.error(t('COMMON.LOAD_ERROR'));
      setDrawerOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileError]);

  const openApplication = (application: Application) => {
    setSelectedApplicationId(application.id);
    setDrawerOpen(true);
  };

  const columns = useApplicantColumns();

  if (jobLoading) {
    return (
      <div className={className}>
        <Spin className="centered-spin" />
      </div>
    );
  }
  if (jobError || !job) {
    return (
      <div className={className}>
        <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />
      </div>
    );
  }

  const salaryBounds = [job.salaryMin, job.salaryMax].filter((v) => v != null);
  const salary = salaryBounds.length ? `${salaryBounds.join(' – ')} ${job.currency}` : '—';
  const totalApplications = job.applicationsCount ?? appData?.meta?.total ?? applications.length;

  const translations = job.translations ?? [];
  const content = translations.find((tr) => tr.languageId === contentLang) ?? translations[0] ?? job;
  const hasContent = hasJobContent(content) || translations.length > 1;

  const fullPublicUrl = () =>
    job.publicUrl?.startsWith('http') ? job.publicUrl : `${window.location.origin}${job.publicUrl}`;
  const copyLink = async () => {
    if (!job.publicUrl) return;
    const ok = await copyText(fullPublicUrl());
    ok ? message.success(t('COMMON.COPIED')) : message.error(t('COMMON.COPY_FAILED'));
  };
  const openLink = () => window.open(fullPublicUrl(), '_blank', 'noopener');

  // The poster and the full job ad are rendered by the API and saved as real
  // files. The page used to write the document into a new window and call
  // window.print(): clients read that as "I cannot download the PDF".
  const downloadDocument = async (format: JobDocumentFormat) => {
    setDownloading(format);
    try {
      const { blob, filename } = await fetchDocument(jobId, format);
      saveBlob(blob, filename);
    } catch (e) {
      message.error(apiErrorMessage(e, t('COMMON.LOAD_ERROR')));
    } finally {
      setDownloading(null);
    }
  };

  const railRow = (icon: React.ReactNode, label: string, value: React.ReactNode) => (
    <div className="rail-row">
      <span className="rail-label">
        {icon}
        {label}
      </span>
      <span className="rail-value">{value}</span>
    </div>
  );

  return (
    <div className={className}>
      <Button
        className="back-button"
        type="link"
        icon={<Icon icon={['fas', 'arrow-left']} />}
        // Always the job list: history.goBack() sent the recruiter wherever
        // they came from (the kanban, a candidate profile...).
        onClick={() => history.push(url.slice(0, url.lastIndexOf('/')))}
      >
        {t('JOBS.BACK_TO_JOBS')}
      </Button>

      <div className="detail-header">
        <div>
          <div className="title-row">
            <h1 className="job-title">{job.title}</h1>
            <JobStatusTag status={job.status} />
          </div>
          {job.languages && job.languages.length > 0 && (
            <div className="language-line">
              {t('JOBS.LANGUAGE')}:<Tag className="language-tag">{job.languages[0].shortcode.toUpperCase()}</Tag>
            </div>
          )}
        </div>

        <Space wrap>
          {/* The public page only exists once published: until then the
              button would open a dead link, so it is replaced by a plain
              statement of why. */}
          {job.publicUrl && job.status === 'published' ? (
            <Button
              icon={<Icon icon={['fas', 'arrow-up-right-from-square']} />}
              onClick={() => window.open(job.publicUrl, '_blank', 'noopener,noreferrer')}
            >
              {t('JOBS.VIEW_PUBLIC')}
            </Button>
          ) : (
            <Tag className="unpublished-tag">
              <Icon icon={['fas', 'triangle-exclamation']} className="unpublished-icon" />
              {t('JOBS.NOT_PUBLISHED')}
            </Tag>
          )}
          <Button icon={<Icon icon={['far', 'pen-to-square']} />} onClick={() => history.push(`${url}/edit`)}>
            {t('JOBS.EDIT')}
          </Button>
          {job.status !== 'published' && (
            <Button
              type="primary"
              icon={<Icon icon={['fas', 'circle-check']} />}
              loading={publish.isLoading}
              onClick={publishJob}
            >
              {t('JOBS.PUBLISH')}
            </Button>
          )}
          {job.status === 'published' && (
            <Button icon={<Icon icon={['fas', 'ban']} />} loading={close.isLoading} onClick={closeJob}>
              {t('JOBS.CLOSE')}
            </Button>
          )}
          <ConfirmDelete onConfirm={deleteJob}>
            <Button danger icon={<Icon icon={['fas', 'trash-can']} />}>
              {t('COMMON.DELETE')}
            </Button>
          </ConfirmDelete>
        </Space>
      </div>

      <div className="detail-body">
        <div className="main-column">
          <Panel padding="28px 32px">
            {translations.length > 1 && (
              <div className="lang-switch-row">
                <FilterRadioGroup
                  value={content.languageId ?? translations[0]?.languageId}
                  onChange={(e) => setContentLang(e.target.value)}
                  options={translations.map((tr) => ({
                    label: tr.shortcode.toUpperCase(),
                    value: tr.languageId,
                  }))}
                />
              </div>
            )}

            {!hasContent && (
              <EmptyState
                icon={['fas', 'align-left']}
                title={t('EMPTY.JOB_CONTENT.TITLE')}
                description={t('EMPTY.JOB_CONTENT.DESC')}
              />
            )}

            <JobContentSections
              description={content.description}
              requirements={content.requirements}
              responsibilities={content.responsibilities}
              benefits={content.benefits}
              conclusion={content.conclusion}
            />
          </Panel>
        </div>

        <div className="side-rail">
          <Panel padding="6px 20px">
            {railRow(
              <Icon icon={['far', 'clock']} className="rail-icon" />,
              t('JOBS.FORM.EMPLOYMENT_TYPES'),
              job.employmentTypes.length ? (
                <span className="stacked-values">
                  {job.employmentTypes.map((e) => (
                    <span key={e}>{t(`EMPLOYMENT_TYPE.${e.toUpperCase()}`, e)}</span>
                  ))}
                </span>
              ) : (
                '—'
              ),
            )}
            {railRow(
              <Icon icon={['fas', 'location-dot']} className="rail-icon" />,
              t('JOBS.FORM.WORK_MODE'),
              job.workMode ? t(`WORK_MODE.${job.workMode.toUpperCase()}`, job.workMode) : '—',
            )}
            {railRow(<Icon icon={['fas', 'money-bill-1']} className="rail-icon" />, t('JOBS.FORM.SALARY_MIN'), salary)}
            {railRow(
              <Icon icon={['fas', 'users']} className="rail-icon" />,
              t('JOBS.COL_APPLICATIONS'),
              <span className="rail-strong">{totalApplications}</span>,
            )}
          </Panel>
          <Panel padding="18px 20px">
            <div className="rail-heading qr-heading">
              <span className="rail-heading-text">
                <Icon icon={['fas', 'qrcode']} className="rail-heading-icon" />
                {t('JOBS.QR_TITLE')}
                {job.qrCode && (
                  <span className={`qr-status${job.qrCode.isActive ? ' active' : ''}`}>
                    {job.qrCode.isActive ? t('COMMON.ACTIVE') : t('COMMON.INACTIVE')}
                  </span>
                )}
              </span>
              <span className="qr-actions">
                <IconAction
                  title={t('COMMON.COPY_LINK')}
                  icon={<Icon icon={['far', 'copy']} />}
                  onClick={copyLink}
                  disabled={!job.publicUrl}
                />
                <IconAction
                  title={t('COMMON.OPEN_IN_NEW_TAB')}
                  icon={<Icon icon={['fas', 'arrow-up-right-from-square']} />}
                  onClick={openLink}
                  disabled={!job.publicUrl}
                />
              </span>
            </div>
            {job.qrCode ? (
              <div className="qr-block">
                <div className={`qr-image-wrap${job.qrCode.isActive ? ' active' : ''}`}>
                  <QrPreview fetchQr={qrFetch} />
                </div>
                {!job.qrCode.isActive && (
                  <div className="qr-overlay">
                    <span className="qr-hint">{t('JOBS.QR_INACTIVE_HINT')}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="qr-unavailable">{t('JOBS.QR_UNAVAILABLE')}</div>
            )}
          </Panel>
          <Panel padding="18px 20px">
            <div className="rail-heading">
              <span className="rail-heading-text">
                <Icon icon={['fas', 'download']} className="rail-heading-icon" />
                {t('JOBS.DOWNLOADS.TITLE')}
              </span>
            </div>
            {DOCUMENT_ROWS.map(({ format, nameKey, hintKey }) => (
              <div
                key={format}
                className={`download-row${downloading ? ' disabled' : ''}`}
                role="button"
                tabIndex={0}
                onClick={() => !downloading && downloadDocument(format)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !downloading) downloadDocument(format);
                }}
              >
                <Icon icon={['fas', 'file-pdf']} className="download-icon pdf" />
                <span className="download-info">
                  <span className="download-name">{t(nameKey)}</span>
                  <span className="download-hint">{t(hintKey)}</span>
                </span>
                {downloading === format ? (
                  <Spin size="small" />
                ) : (
                  <Icon icon={['fas', 'download']} className="download-action" />
                )}
              </div>
            ))}
            <div
              className={`download-row${job.publicUrl ? '' : ' disabled'}`}
              role="button"
              tabIndex={0}
              onClick={copyLink}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') copyLink();
              }}
            >
              <Icon icon={['fas', 'link']} className="download-icon" />
              <span className="download-info">
                <span className="download-name">{t('JOBS.DOWNLOADS.LINK')}</span>
                <span className="download-hint">{job.publicUrl ? fullPublicUrl() : '—'}</span>
              </span>
              <Icon icon={['far', 'copy']} className="download-action" />
            </div>
          </Panel>
          <Panel padding="18px 20px">
            <div className="rail-heading">
              <span className="rail-heading-text">
                <Icon icon={['fas', 'user-check']} className="rail-heading-icon" />
                {t('JOBS.NOTIFY.TITLE')}
              </span>
            </div>
            <div className="notify-hint">{t('JOBS.NOTIFY.HINT')}</div>
            {(interviewers ?? []).map((person) => (
              <label key={person.id} className="notify-row">
                <Checkbox
                  checked={(job.notifyUserIds ?? []).includes(person.id)}
                  disabled={update.isLoading}
                  onChange={(e) => toggleResponsible(person.id, e.target.checked)}
                />
                <span className="notify-name">{person.name}</span>
              </label>
            ))}
            {(interviewers ?? []).length === 0 && <div className="notify-empty">{t('JOBS.NOTIFY.EMPTY')}</div>}
          </Panel>
          {false && job.boardPostings.length > 0 && (
            <Panel padding="18px 20px">
              <div className="rail-heading">
                <span className="rail-heading-text">
                  <Icon icon={['fas', 'bullhorn']} className="rail-heading-icon" />
                  {t('JOBS.BOARDS.TITLE')}
                </span>
              </div>
              {job.boardPostings.map((posting) => (
                <div className="board-row" key={posting.channel}>
                  <span className="board-name">{t(`JOBS.BOARDS.CHANNEL.${posting.channel.toUpperCase()}`)}</span>
                  <span className={`board-status ${posting.status}`}>
                    {t(`JOBS.BOARDS.STATUS.${posting.status.toUpperCase()}`)}
                  </span>
                </div>
              ))}
            </Panel>
          )}
        </div>
      </div>

      {(appsLoading || applications.length > 0 || archived !== 'active') && (
        <div className="applicants-section">
          <div className="applicants-header">
            <h2 className="section-title">
              {t('JOBS.APPLICANTS')} ({totalApplications})
            </h2>
            <FilterRadioGroup
              value={archived}
              onChange={(e) => setArchived(e.target.value)}
              options={[
                { label: t('ARCHIVE.FILTER_ACTIVE'), value: 'active' },
                { label: t('ARCHIVE.FILTER_ARCHIVED'), value: 'archived' },
                { label: t('ARCHIVE.FILTER_ALL'), value: 'all' },
              ]}
            />
          </div>
          <Panel>
            <Table
              className="clickable-table"
              dataSource={applications}
              columns={columns}
              rowKey="id"
              loading={appsLoading}
              pagination={{ hideOnSinglePage: true }}
              onRow={(a) => ({
                onClick: () => openApplication(a as Application),
                style: { opacity: (a as Application).archivedAt ? 0.55 : undefined },
              })}
            />
          </Panel>
        </div>
      )}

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

const JobDetailPageStyled = styled(JobDetailPage)`
  .unpublished-tag {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 5px 14px;
    border-radius: 999px;
    border: 1px solid #f0a9a4;
    background: #fdeceb;
    color: ${colors.red};
    font-size: 13px;
    font-weight: 700;
  }

  .unpublished-icon {
    font-size: 13px;
  }

  .centered-spin {
    display: block;
    margin: 40px auto;
  }

  .error-alert {
    margin-top: 16px;
  }

  .back-button {
    padding-left: 0;
    margin-bottom: 8px;
  }

  .detail-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    flex-wrap: wrap;

    .ant-btn {
      border: none;
    }
  }

  .title-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 8px;
  }

  .job-title {
    font-size: 24px;
    font-weight: 800;
    margin: 0;
  }

  .language-line {
    color: ${colors.grey};
    font-size: 13px;
    margin-bottom: 22px;
  }

  .language-tag {
    border-radius: 5px;
    margin-left: 6px;
  }

  .detail-body {
    display: flex;
    gap: 24px;
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .main-column {
    flex: 1 1 560px;
    min-width: 0;
  }

  .lang-switch-row {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 16px;
  }

  .side-rail {
    flex: 0 0 300px;
    position: sticky;
    top: 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .rail-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 9px 0;
    border-bottom: 1px solid ${colors.greyLight};

    &:last-child {
      border-bottom: none;
    }
  }

  .rail-label {
    color: ${colors.grey};
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .rail-icon {
    color: ${colors.green};
    font-size: 13px;
    width: 15px;
  }

  .rail-value {
    font-weight: 700;
    text-align: right;
  }

  .rail-strong {
    color: ${colors.green};
    font-weight: 800;
  }

  .stacked-values {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }

  .rail-heading {
    font-weight: 700;
    margin-bottom: 12px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .rail-heading-icon {
    color: ${colors.green};
    font-size: 13px;
  }

  .qr-block {
    position: relative;
  }

  .qr-image-wrap {
    filter: blur(5px);
    opacity: 0.5;
    pointer-events: none;
    user-select: none;

    &.active {
      filter: none;
      opacity: 1;
      pointer-events: auto;
      user-select: auto;
    }

    .ant-btn {
      border: none;
    }
  }

  .qr-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px;
  }

  .qr-hint {
    background: #fff;
    border: 1px solid ${colors.greyLight};
    border-radius: 8px;
    padding: 8px 12px;
    font-size: 12px;
    font-weight: 600;
    color: ${colors.grey};
    text-align: center;
    box-shadow: 0 1px 4px rgba(39, 49, 64, 0.12);
  }

  .qr-unavailable {
    color: ${colors.grey};
    font-size: 12px;
    margin-bottom: 18px;
  }

  .notify-hint {
    font-size: 12.5px;
    line-height: 1.5;
    color: ${colors.grey};
    margin-bottom: 12px;
  }

  .notify-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 2px;
    cursor: pointer;
  }

  .notify-name {
    font-size: 13.5px;
    font-weight: 500;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .notify-empty {
    font-size: 13px;
    color: ${colors.grey};
  }

  .download-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border: 1px solid ${colors.greyLight};
    border-radius: 10px;
    margin-bottom: 10px;
    cursor: pointer;

    &:last-child {
      margin-bottom: 0;
    }

    &:hover {
      border-color: ${colors.green};
    }

    &.disabled {
      opacity: 0.5;
      pointer-events: none;
    }
  }

  .download-icon {
    color: ${colors.grey};
    font-size: 18px;
    flex: none;

    &.pdf {
      color: ${colors.red};
    }
  }

  .download-info {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }

  .download-name {
    font-size: 13px;
    font-weight: 700;
    color: ${colors.blue};
  }

  .download-hint {
    font-size: 11.5px;
    color: ${colors.grey};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .download-action {
    color: ${colors.green};
    flex: none;
  }

  .board-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 7px 0;
  }

  .board-name {
    font-size: 13px;
    font-weight: 600;
    color: ${colors.blue};
  }

  .board-status {
    font-size: 11.5px;
    font-weight: 700;
    padding: 2px 10px;
    border-radius: 999px;
    background: ${colors.greyLight};
    color: ${colors.grey};

    &.published {
      background: ${colors.greenExtraLight};
      color: ${colors.green};
    }

    &.failed {
      background: ${colors.redLight};
      color: ${colors.redDark};
    }
  }

  .qr-heading {
    justify-content: space-between;
  }

  .rail-heading-text {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .qr-actions {
    display: flex;
    gap: 6px;

    .ant-btn-icon-only > * {
      font-size: 12px !important;
    }

    .ant-btn {
      width: 25px;
      height: 25px;
      padding: 0;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: ${colors.greenExtraLight};
      color: ${colors.green};

      &:hover {
        background: ${colors.greenExtraLight};
        color: ${colors.green};
      }

      &[disabled] {
        opacity: 0.4;
      }
    }
  }

  .qr-status {
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 10px;
    background: ${colors.greyLight};
    color: ${colors.grey};

    &.active {
      background: ${colors.greenExtraLight};
      color: ${colors.green};
    }
  }

  .applicants-section {
    margin-top: 24px;
  }

  .applicants-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }

  .section-title {
    font-size: 15px;
    font-weight: 600;
    color: #1f2c3d;
    margin: 0;
  }

  .clickable-table {
    .ant-table-row {
      cursor: pointer;
    }
  }

  .candidate-cell {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .candidate-name {
    font-weight: 700;
  }
`;

export default JobDetailPageStyled;
