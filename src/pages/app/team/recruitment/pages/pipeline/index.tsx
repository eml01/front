import { Application, CandidateDetails } from '@/pages/app/team/recruitment/types';
import {
  useApplicationProfile,
  useApplications,
  useArchiveApplication,
  useMoveApplication,
} from '@/pages/app/team/recruitment/hooks/useApplications';
import { useJobs } from '@/pages/app/team/recruitment/hooks/useJobs';
import { usePipeline, usePipelines } from '@/pages/app/team/recruitment/hooks/usePipelines';
import {
  CandidateDrawer,
  EmptyState,
  FilterRadioGroup,
  FilterSelect,
  HireToDepartmentModal,
  Panel,
} from '@/pages/app/team/recruitment/components';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import moment from 'moment';
import colors from '@/styles/colors';
import { Alert, Checkbox, Modal, Spin, Table, message } from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import DraggableCard from './DraggableCard';
import ProposeTrialModal from '@/pages/app/team/recruitment/components/candidate-drawer/ProposeTrialModal';
import ScheduleInterviewModal from '@/pages/app/team/recruitment/pages/interviews/ScheduleInterviewModal';
import { useTrialSettings } from '@/pages/app/team/recruitment/hooks/useTrial';
import DroppableColumn from './DroppableColumn';
import { usePipelineColumns } from './hooks/use-pipeline-columns';

const PipelineBoardPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const [mode, setMode] = useState<'board' | 'table'>('board');
  const [selectedJobId, setSelectedJobId] = useState<string | undefined>();
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [justMovedId, setJustMovedId] = useState<string | null>(null);
  const [hireCandidate, setHireCandidate] = useState<CandidateDetails | null>(null);
  const [hireApplicationId, setHireApplicationId] = useState<string | null>(null);
  const [trialApplicationId, setTrialApplicationId] = useState<string | null>(null);
  const [interviewApplicationId, setInterviewApplicationId] = useState<string | null>(null);
  const { data: trialSettings } = useTrialSettings();
  const flashTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const { data: jobsData, isLoading: jobsLoading, isError: jobsError } = useJobs({ perPage: 100 });
  const jobs = jobsData?.jobs ?? [];

  const selectedJob = jobs.find((j) => j.id === selectedJobId);
  const { data: pipeline, isError: pipelineError } = usePipeline(selectedJob?.pipelineId);
  const { data: pipelines, isLoading: pipelinesLoading } = usePipelines();
  const defaultPipelineId = pipelines?.find((p) => p.isDefault)?.id ?? pipelines?.[0]?.id;
  const { data: defaultPipeline } = usePipeline(selectedJob?.pipelineId ? undefined : defaultPipelineId);
  const { data: appData, isLoading: appsLoading, isError } = useApplications({ jobId: selectedJobId, perPage: 100 });
  const applications = appData?.applications ?? [];
  const navIdx = applications.findIndex((a) => a.id === selectedApplicationId);
  const move = useMoveApplication();
  const archive = useArchiveApplication();
  const trialApplication = applications.find((a) => a.id === trialApplicationId);

  // A refused card has nothing left to decide, and the column fills up fast.
  // Taking it off the board loses nothing: the application stays behind the
  // "Archived" filter of the candidates screen, and the candidate keeps their
  // place in the talent pool if they agreed to it.
  const confirmRemove = (appl: Application) => {
    const { firstName, lastName, consentTalentPool } = appl.candidateDetails;
    Modal.confirm({
      title: t('ARCHIVE.CONFIRM_TITLE_NAMED', { name: `${firstName} ${lastName}` }),
      content: t(consentTalentPool ? 'ARCHIVE.CONFIRM_POOL' : 'ARCHIVE.CONFIRM_NO_POOL', { name: firstName }),
      okText: t('ARCHIVE.CONFIRM_OK'),
      okButtonProps: { danger: true },
      cancelText: t('COMMON.CANCEL'),
      // Both branches resolve: a failed call reports itself and still closes
      // the dialog, rather than leaving a spinner on the OK button.
      onOk: () =>
        archive.mutateAsync(appl.id).then(
          () => message.success(t('ARCHIVE.DONE')),
          (e) => message.error(apiErrorMessage(e, t('ARCHIVE.FAILED'))),
        ),
    });
  };

  // Leaving the interview column calls off whatever was planned there, and the
  // candidate is told by email: the confirmation says so before it happens.
  const meetingWarning = (
    appl: Application,
    fromStage: { type?: string },
    toStage: { type?: string },
  ): React.ReactNode => {
    const meeting = appl.interview;
    if (!meeting || meeting.status === 'cancelled') return null;
    // A meeting that already took place is marked done, not cancelled, and the
    // candidate hears nothing: there is nothing to warn about.
    if (meeting.status === 'confirmed' && meeting.at && moment(meeting.at).isBefore(moment())) return null;
    if (fromStage.type !== toStage.type && !['interview', 'trial'].includes(fromStage.type ?? '')) return null;
    if (fromStage.type === toStage.type) return null;

    const isTrial = meeting.category === 'trial';
    const key = `PIPELINE.MOVE_CANCELS_${isTrial ? 'TRIAL' : 'INTERVIEW'}${meeting.status === 'confirmed' ? '' : '_PROPOSAL'}`;

    return (
      // Modal.confirm renders in a portal, out of reach of the page styles.
      <div style={{ marginTop: 10, color: colors.red, fontWeight: 600 }}>
        {t(key, {
          name: appl.candidateDetails.firstName,
          date: meeting.at ? moment(meeting.at).format('DD/MM/YYYY HH:mm') : '',
        })}
      </div>
    );
  };

  const moveCard = (applicationId: string, toStageId: string) => {
    const stages = pipeline?.stages ?? defaultPipeline?.stages ?? [];
    const target = stages.find((s) => s.id === toStageId);
    const appl = applications.find((a) => a.id === applicationId);
    const currentStage = stages.find((s) => s.id === appl?.pipelineStageId);

    // Moving BACK in the pipeline is unusual enough to always confirm: a drag
    // one column too far silently rewinds the whole process otherwise.
    if (appl && target && currentStage && target.order < currentStage.order) {
      Modal.confirm({
        title: t('PIPELINE.MOVE_BACK_TITLE'),
        content: (
          <>
            <div>
              {t('PIPELINE.MOVE_BACK_CONFIRM', {
                name: `${appl.candidateDetails.firstName} ${appl.candidateDetails.lastName}`,
                stage: target.name,
              })}
            </div>
            {meetingWarning(appl, currentStage, target)}
          </>
        ),
        okText: t('PIPELINE.MOVE_BACK_OK'),
        cancelText: t('COMMON.CANCEL'),
        onOk: () => doMoveCard(applicationId, toStageId),
      });
      return;
    }

    // Landing in the rejected column mails the candidate, so the recruiter
    // gets the say: ticked by default, untick to reject quietly.
    if (appl && target?.isRejected) {
      let notify = true;
      Modal.confirm({
        title: t('PIPELINE.REJECT_TITLE', {
          name: `${appl.candidateDetails.firstName} ${appl.candidateDetails.lastName}`,
        }),
        content: (
          <Checkbox defaultChecked onChange={(e) => {
            notify = e.target.checked;
          }}
          >
            {t('PIPELINE.REJECT_NOTIFY')}
          </Checkbox>
        ),
        okText: t('DRAWER.ACTIONS.REJECT'),
        okButtonProps: { danger: true },
        cancelText: t('COMMON.CANCEL'),
        onOk: () => doMoveCard(applicationId, toStageId, notify),
      });
      return;
    }

    doMoveCard(applicationId, toStageId);
  };

  const doMoveCard = (applicationId: string, toStageId: string, notifyCandidate?: boolean) => {
    const stages = pipeline?.stages ?? defaultPipeline?.stages ?? [];
    const to = stages.find((s) => s.id === toStageId);
    const cameFrom = applications.find((a) => a.id === applicationId)?.stage ?? null;

    // Landing in Interview or Trial means proposing one, and the proposal is
    // what moves the card: the API puts it in the right column once something
    // is actually offered. Moving first would cancel the meeting the card was
    // leaving, and mail the candidate, for a popup the recruiter may close.
    if (to && cameFrom?.id !== to.id) {
      if (to.type === 'interview') {
        setInterviewApplicationId(applicationId);
        return;
      }
      if (to.type === 'trial' && trialSettings?.trialEnabled) {
        setTrialApplicationId(applicationId);
        return;
      }
    }

    setJustMovedId(applicationId);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setJustMovedId((id) => (id === applicationId ? null : id)), 900);
    move.mutate(
      { id: applicationId, payload: { pipelineStageId: toStageId, notifyCandidate } },
      {
        onSuccess: () => {
          if (!to?.isHired) return;
          const appl = applications.find((a) => a.id === applicationId);
          if (appl) {
            setHireCandidate(appl.candidateDetails);
            setHireApplicationId(applicationId);
          }
        },
        onError: (e) => message.error(apiErrorMessage(e, t('PIPELINE.MOVE_FAILED'))),
      },
    );
  };

  useEffect(() => {
    if (pipelineError) {
      message.error(t('COMMON.LOAD_ERROR'));
    }
  }, [pipelineError, t]);

  const boardStages = useMemo(() => {
    if (pipeline?.stages?.length) {
      return [...pipeline.stages]
        .sort((a, b) => a.order - b.order)
        .map((s) => ({ id: s.id, name: s.name, color: s.color }));
    }
    const byId = new Map<string, { id: string; name: string; color: string; order: number }>();
    (defaultPipeline?.stages ?? []).forEach((s) =>
      byId.set(s.id, { id: s.id, name: s.name, color: s.color, order: s.order }),
    );
    applications.forEach((a) => {
      if (a.stage && !byId.has(a.stage.id)) byId.set(a.stage.id, { ...a.stage });
    });
    return Array.from(byId.values())
      .sort((a, b) => a.order - b.order)
      .map((s) => ({ id: s.id, name: s.name, color: s.color }));
  }, [pipeline, defaultPipeline, applications]);

  const cardsByStage = useMemo(() => {
    const grouped = new Map<string, Application[]>();
    applications.forEach((a) => {
      const list = grouped.get(a.pipelineStageId);
      if (list) list.push(a);
      else grouped.set(a.pipelineStageId, [a]);
    });
    return grouped;
  }, [applications]);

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

  const tableColumns = usePipelineColumns();

  if (jobsLoading) {
    return (
      <div className={className}>
        <Spin className="centered-spin" />
      </div>
    );
  }
  if (jobsError) return <Alert type="error" showIcon message={t('COMMON.LOAD_ERROR')} />;

  return (
    <div className={className}>
      <div className="controls">
        {jobs.length > 0 && (
          <FilterSelect
            className="job-select"
            value={selectedJobId}
            onChange={(v: string | undefined) => setSelectedJobId(v)}
            allowClear
            placeholder={t('COMMON.ALL_JOBS')}
            options={jobs.map((j) => ({ value: j.id, label: j.title }))}
          />
        )}
        <FilterRadioGroup
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          options={[
            { label: t('COMMON.BOARD'), value: 'board' },
            { label: t('COMMON.TABLE'), value: 'table' },
          ]}
        />
      </div>

      {isError && <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}

      {mode === 'board' ? (
        <Spin spinning={appsLoading}>
          {boardStages.length === 0 && !appsLoading && !pipelinesLoading ? (
            <EmptyState
              icon={['fas', 'users']}
              title={t('EMPTY.APPLICATIONS.TITLE')}
              description={t('EMPTY.APPLICATIONS.DESC')}
            />
          ) : (
            <DndProvider backend={HTML5Backend}>
              <div className="board">
                {boardStages.map((stage) => {
                  const cards = cardsByStage.get(stage.id) ?? [];
                  return (
                    <DroppableColumn key={stage.id} onDropCard={moveCard} stageId={stage.id}>
                      <div className="column-header">
                        <span className="stage-dot" style={{ background: stage.color }} />
                        <span className="stage-name">{stage.name}</span>
                        <span className="stage-count">{cards.length}</span>
                      </div>
                      {cards.map((application) => (
                        <DraggableCard
                          key={application.id}
                          application={application}
                          flash={application.id === justMovedId}
                          onClick={() => openApplication(application)}
                          onRemove={confirmRemove}
                        />
                      ))}
                    </DroppableColumn>
                  );
                })}
              </div>
            </DndProvider>
          )}
        </Spin>
      ) : (
        <Panel>
          <Table
            dataSource={applications}
            columns={tableColumns}
            rowKey="id"
            loading={appsLoading}
            pagination={{ hideOnSinglePage: true }}
            onRow={(application) => ({
              onClick: () => openApplication(application),
              style: { cursor: 'pointer' },
            })}
          />
        </Panel>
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

      <ScheduleInterviewModal
        visible={interviewApplicationId != null}
        fromStageMove
        applicationId={interviewApplicationId ?? undefined}
        onCancel={() => setInterviewApplicationId(null)}
      />

      {trialApplicationId && (
        <ProposeTrialModal
          open
          applicationId={trialApplicationId}
          defaultDurationMinutes={trialSettings?.defaultDurationMinutes}
          availability={trialApplication?.candidateDetails.availability}
          availabilityNote={trialApplication?.interviewAvailability}
          candidateName={
            trialApplication
              ? `${trialApplication.candidateDetails.firstName} ${trialApplication.candidateDetails.lastName}`
              : undefined
          }
          jobTitle={trialApplication?.jobTitle}
          onClose={() => setTrialApplicationId(null)}
        />
      )}

      <HireToDepartmentModal
        open={hireCandidate != null}
        candidate={hireCandidate}
        applicationId={hireApplicationId}
        onClose={() => {
          setHireCandidate(null);
          setHireApplicationId(null);
        }}
      />
    </div>
  );
};

const PipelineBoardPageStyled = styled(PipelineBoardPage)`
  .centered-spin {
    display: block;
    margin: 40px auto;
  }

  .controls {
    display: flex;
    gap: 8px;
    align-items: center;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  .job-select {
    width: 220px;
  }

  .error-alert {
    margin-bottom: 12px;
  }

  /* Columns share the full page width (a 4-stage board fills the screen);
     each keeps a minimum width, so many stages scroll horizontally instead
     of squeezing. Each column is its own card rather than a cell inside one
     big white board. */
  .board {
    display: flex;
    gap: 14px;
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .board-column {
    flex: 1 1 0;
    min-width: 210px;
    background: ${rc.surface};
    border: 1px solid ${rc.line};
    border-radius: ${rc.radiusLg}px;
    padding: 12px;
    min-height: 300px;
    transition: border-color 0.15s ease, background 0.15s ease;

    &.is-over {
      background: ${rc.tint};
      border-color: ${rc.green};
    }
  }

  .column-header {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-bottom: 12px;
  }

  .stage-dot {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex: 0 0 auto;
  }

  .stage-name {
    font-size: 13px;
    font-weight: 600;
    color: ${rc.text};
  }

  .stage-count {
    margin-left: auto;
    font-size: 12px;
    font-weight: 600;
    color: ${rc.textMuted};
  }

  .drag-wrapper {
    opacity: 1;
    cursor: grab;

    &.dragging {
      opacity: 0.4;
    }
  }

  .pipeline-card {
    background: ${rc.surface};
    border: 1px solid ${rc.line};
    border-radius: 12px;
    padding: 12px;
    margin-bottom: 8px;
    cursor: pointer;
    box-shadow: 0 1px 2px rgba(31, 44, 61, 0.05);
    transition: background 0.6s ease, border-color 0.6s ease, box-shadow 0.15s ease;

    &.hover {
      border-color: ${rc.green};
      box-shadow: 0 4px 12px rgba(31, 44, 61, 0.08);
    }

    /* The meeting fell through: the card says so at a glance. */
    &.is-cancelled {
      background: #fff4f2;
      border-color: ${colors.redLight};
    }

    &.pulse {
      background: ${rc.tint};
      border-color: ${rc.green};
    }
  }

  .card-head {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .card-identity {
    min-width: 0;
  }

  .card-actions {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .card-meeting {
    display: flex;
    align-items: center;
    font-size: 13px;
  }

  /* Kept out of the way until the recruiter points at the card: a bin next to
     every refused candidate reads as an invitation to click it. */
  .card-remove {
    display: flex;
    align-items: center;
    padding: 0;
    border: 0;
    background: none;
    color: ${rc.textFaint};
    font-size: 12px;
    cursor: pointer;
    opacity: 0;
    transition: opacity 0.15s ease, color 0.15s ease;

    &:hover,
    &:focus-visible {
      color: ${colors.red};
      opacity: 1;
    }
  }

  .pipeline-card.hover .card-remove {
    opacity: 1;
  }

  /* Nothing hovers on a touch screen. */
  @media (hover: none) {
    .card-remove {
      opacity: 1;
    }
  }

  .card-meeting-line {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.2;
  }

  .card-meeting-more {
    color: ${rc.textFaint};
    font-weight: 500;
  }

  .card-name {
    font-size: 13px;
    font-weight: 600;
    color: ${rc.text};
    line-height: 1.25;
  }

  .card-role {
    font-size: 11px;
    color: ${rc.textMuted};
    line-height: 1.2;
  }

  .card-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 9px;
  }

  .card-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 10px;
    padding-top: 9px;
    border-top: 1px solid ${rc.line};
  }

  .card-age {
    font-size: 11px;
    color: ${rc.textFaint};
  }

  .card-go {
    color: ${rc.textFaint};
    font-size: 11px;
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

export default PipelineBoardPageStyled;
