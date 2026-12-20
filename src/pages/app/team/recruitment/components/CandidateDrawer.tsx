import Icon from '@/components/icon/Icon';
import { ApplicationDocument, ApplicationProfile, Reference } from '@/pages/app/team/recruitment/types';
import {
  useArchiveApplication,
  useConvertApplication,
  useDeleteReference,
  useDownloadDocument,
  useMoveApplication,
} from '@/pages/app/team/recruitment/hooks/useApplications';
import { useInterviewDocumentDownload } from '@/pages/app/team/recruitment/hooks/useInterviews';
import { useAddToTalentPool } from '@/pages/app/team/recruitment/hooks/useTalentPool';
import { apiErrorMessage, saveBlob, stageDotStyle } from '@/pages/app/team/recruitment/utils';
import colors from '@/styles/colors';
import { AVAILABILITY_MOMENTS, AVAILABILITY_WEEKDAYS } from '@/pages/app/team/recruitment/utils/availability';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import { Button, Dropdown, Menu, Modal, Select, Tabs, Tooltip, message } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled, { css } from 'styled-components';
import ScheduleInterviewModal from '@/pages/app/team/recruitment/pages/interviews/ScheduleInterviewModal';
import CandidateAvatar from './CandidateAvatar';
import SourceTag from './SourceTag';
import HireToDepartmentModal from './HireToDepartmentModal';
import ReferenceModal from './ReferenceModal';
import { CancelInterviewModal } from './candidate-drawer/CancelInterviewModal';
import { EmailModal } from './candidate-drawer/EmailModal';
import { RejectModal } from './candidate-drawer/RejectModal';
import ProposeTrialModal from './candidate-drawer/ProposeTrialModal';
import {
  DocumentsTab,
  EmailsTab,
  InterviewsTab,
  NotesTab,
  OverviewTab,
  ReferencesTab,
  TimelineTab,
} from './candidate-drawer/DrawerTabs';

type Props = {
  application: ApplicationProfile | null;
  open: boolean;
  onClose: () => void;
  activeTab?: string;
  readOnly?: boolean;
  // Prev/next navigation through the list the profile was opened from.
  nav?: { label: string; onPrev?: () => void; onNext?: () => void };
};

const CandidateDrawerInner: React.FC<Props & { application: ApplicationProfile }> = ({
  application,
  open,
  onClose,
  activeTab,
  readOnly,
  nav,
}) => {
  const { t } = useTranslation('recruitment');
  const app = application;
  const { candidateDetails: c } = app;
  const fullName = `${c.firstName} ${c.lastName}`;

  const move = useMoveApplication();
  const convert = useConvertApplication();
  const archive = useArchiveApplication();
  const addToPool = useAddToTalentPool();
  const deleteReference = useDeleteReference();
  const downloadDoc = useDownloadDocument();
  const downloadInterviewDoc = useInterviewDocumentDownload();

  const [rejectOpen, setRejectOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [trialOpen, setTrialOpen] = useState(false);
  const [hireOpen, setHireOpen] = useState(false);
  const [refModalOpen, setRefModalOpen] = useState(false);
  const [editingRef, setEditingRef] = useState<Reference | null>(null);
  const [cancelInterviewId, setCancelInterviewId] = useState<string | null>(null);
  const [tab, setTab] = useState(activeTab ?? 'overview');
  const [preview, setPreview] = useState<{ doc: ApplicationDocument; url: string; blob: Blob | null } | null>(null);
  const [photo, setPhoto] = useState<{ url: string; blob: Blob } | null>(null);
  const [cvUrl, setCvUrl] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab) setTab(activeTab);
  }, [activeTab]);

  // Left/right arrows step through the candidate list, unless the user is
  // typing or a nested overlay (reject, email, schedule, preview...) is open.
  const overlayOpen =
    rejectOpen ||
    emailOpen ||
    scheduleOpen ||
    trialOpen ||
    hireOpen ||
    refModalOpen ||
    cancelInterviewId !== null ||
    preview !== null;
  useEffect(() => {
    if (!open || !nav || overlayOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
      )
        return;
      if (e.key === 'ArrowLeft') nav.onPrev?.();
      else nav.onNext?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, nav, overlayOpen]);

  // The candidate's selfie arrives as a document; the endpoint needs the
  // Bearer header, so it is fetched as a blob and shown via an object URL.
  const photoDoc =
    app.documents.find((d) => d.type === 'photo' && d.isCurrentApplication) ??
    app.documents.find((d) => d.type === 'photo');
  const photoDocId = photoDoc?.id;
  useEffect(() => {
    if (!photoDocId) return undefined;
    let url: string | null = null;
    let cancelled = false;
    downloadDoc.mutate(
      { applicationId: app.id, documentId: photoDocId },
      {
        onSuccess: (blob) => {
          if (cancelled) return;
          url = URL.createObjectURL(blob);
          setPhoto({ url, blob });
        },
      },
    );
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [photoDocId, app.id]);

  // The CV previews inline in the rail so the recruiter reads it without a
  // click; PDFs only (an embedded viewer for docx does not exist).
  const cvDoc =
    app.documents.find((d) => d.type === 'cv' && d.isCurrentApplication && /\.pdf$/i.test(d.name)) ??
    app.documents.find((d) => d.type === 'cv' && /\.pdf$/i.test(d.name));
  const cvDocId = cvDoc?.id;
  useEffect(() => {
    if (!cvDocId) return undefined;
    let url: string | null = null;
    let cancelled = false;
    downloadDoc.mutate(
      { applicationId: app.id, documentId: cvDocId },
      {
        onSuccess: (blob) => {
          if (cancelled) return;
          url = URL.createObjectURL(blob);
          setCvUrl(url);
        },
      },
    );
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [cvDocId, app.id]);

  const applied = app.appliedAt ? moment(app.appliedAt) : null;
  const subtitle = [
    app.jobTitle,
    app.employmentType && t(`EMPLOYMENT_TYPE.${app.employmentType.toUpperCase()}`, app.employmentType),
    applied?.isValid() && t('DRAWER.APPLIED_AGO', { time: applied.fromNow() }),
  ]
    .filter(Boolean)
    .join(' · ');

  const onHireStage = !!app.availableStages.find((s) => s.id === app.pipelineStageId)?.isHired;
  const alreadyStaff = !!app.employeeRecordId;
  const canConvert = !!c.phone && onHireStage && !alreadyStaff;
  const convertHint = alreadyStaff
    ? t('DRAWER.CONVERT_HINT_DONE')
    : !onHireStage
    ? t('DRAWER.CONVERT_HINT_STAGE')
    : !c.phone
    ? t('DRAWER.CONVERT_HINT')
    : undefined;
  const onError = (e: unknown) => message.error(apiErrorMessage(e, t('COMMON.LOAD_ERROR')));

  // A decisive action (trial or interview proposed, rejection, advance) closes
  // the drawer and stops there. Moving to the next candidate stays a deliberate
  // gesture: the arrows, or the keyboard.
  const closeAfterAction = () => onClose();

  const downloadDocument = (doc: ApplicationProfile['documents'][number]) =>
    downloadDoc.mutate(
      { applicationId: app.id, documentId: doc.id },
      {
        onSuccess: (blob) => saveBlob(blob, doc.name),
        onError,
      },
    );

  const isImageDoc = (doc: ApplicationDocument) =>
    doc.mimeType.startsWith('image/') || /\.(jpe?g|png|webp|gif)$/i.test(doc.name);
  const isPdfDoc = (doc: ApplicationDocument) => doc.mimeType === 'application/pdf' || /\.pdf$/i.test(doc.name);
  const isVideoDoc = (doc: ApplicationDocument) =>
    doc.mimeType.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(doc.name);

  // Images and PDFs open in a preview modal; anything else keeps the plain
  // download (the browser cannot render it inline anyway).
  const openDocument = (doc: ApplicationProfile['documents'][number]) => {
    // Videos play straight from the bucket via their signed URL: no blob
    // fetch (the download endpoint redirects cross-origin for them).
    if (isVideoDoc(doc) && doc.previewUrl) {
      setPreview({ doc, url: doc.previewUrl, blob: null });
      return;
    }
    if (!isImageDoc(doc) && !isPdfDoc(doc)) {
      downloadDocument(doc);
      return;
    }
    downloadDoc.mutate(
      { applicationId: app.id, documentId: doc.id },
      {
        onSuccess: (blob) => setPreview({ doc, url: URL.createObjectURL(blob), blob }),
        onError,
      },
    );
  };

  const closePreview = () => {
    if (preview?.blob) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };

  // Closing the profile popup must also tear down the document preview:
  // the popup only hides its DOM, so a playing video would keep its audio
  // running invisibly.
  useEffect(() => {
    if (!open && preview) closePreview();
  }, [open, preview]);

  const downloadInterviewDocument = (interviewId: string) =>
    downloadInterviewDoc.mutate(interviewId, {
      onSuccess: (blob) => saveBlob(blob, `interview-${interviewId}.pdf`),
      onError,
    });

  const doConvert = () =>
    convert.mutate(app.id, {
      onSuccess: () => message.success(t('DRAWER.CONVERTED')),
      onError: (e) => message.error(apiErrorMessage(e, t('DRAWER.CONVERT_FAILED'))),
    });

  // Offered on refused candidates only, and only ever hides the card: the
  // application stays behind the "Archived" filter and the candidate keeps
  // their place in the talent pool if they agreed to it.
  const doArchive = () =>
    Modal.confirm({
      title: t('ARCHIVE.CONFIRM_TITLE_NAMED', { name: `${c.firstName} ${c.lastName}` }),
      content: t(c.consentTalentPool ? 'ARCHIVE.CONFIRM_POOL' : 'ARCHIVE.CONFIRM_NO_POOL', { name: c.firstName }),
      okText: t('ARCHIVE.CONFIRM_OK'),
      okButtonProps: { danger: true },
      cancelText: t('COMMON.CANCEL'),
      onOk: () =>
        archive.mutateAsync(app.id).then(
          () => {
            message.success(t('ARCHIVE.DONE'));
            onClose();
          },
          (e) => message.error(apiErrorMessage(e, t('ARCHIVE.FAILED'))),
        ),
    });

  // The same header, stage picker and body serve both shells: the overlay
  // drawer used from the dashboard and pipeline, and the inline panel the
  // candidates screen sits beside its table.
  // Clicking the avatar opens the candidate's photo full size: recruiters
  // want to see who they are dealing with. A fresh object URL is created for
  // the modal so closing it never revokes the avatar's own URL.
  const openPhoto = () => {
    if (!photo || !photoDoc) return;
    setPreview({ doc: photoDoc, url: URL.createObjectURL(photo.blob), blob: photo.blob });
  };

  const header = (
    <div className="identity">
      <div className="title-row">
        {photo ? (
          <span
            role="button"
            tabIndex={0}
            style={{ cursor: 'zoom-in', display: 'inline-flex' }}
            onClick={openPhoto}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') openPhoto();
            }}
          >
            <CandidateAvatar name={fullName} size={56} src={photo.url} />
          </span>
        ) : (
          <CandidateAvatar name={fullName} size={56} />
        )}
        <span>
          <div className="title-name">{fullName}</div>
          <div className="title-subtitle">{subtitle}</div>
        </span>
      </div>
    </div>
  );

  // Every stage except the current one is a valid move target; the rejected
  // one routes to the reject popup so the reason still gets captured.
  const advanceTargets = app.availableStages.filter((st) => st.id !== app.pipelineStageId);

  const availabilityGrid = c.availability ?? [];

  // Leaving the interview stage calls off what was planned there and mails the
  // candidate: say so before the move, not after.
  const meetingWarning = (target: { type?: string }): React.ReactNode => {
    const meeting = app.interview;
    const current = app.availableStages.find((s) => s.id === app.pipelineStageId);
    if (!meeting || meeting.status === 'cancelled') return null;
    // A meeting that already took place is marked done, not cancelled, and the
    // candidate hears nothing: there is nothing to warn about.
    if (meeting.status === 'confirmed' && meeting.at && moment(meeting.at).isBefore(moment())) return null;
    if (!['interview', 'trial'].includes(current?.type ?? '') || current?.type === target.type) return null;

    const isTrial = meeting.category === 'trial';
    const key = `PIPELINE.MOVE_CANCELS_${isTrial ? 'TRIAL' : 'INTERVIEW'}${meeting.status === 'confirmed' ? '' : '_PROPOSAL'}`;

    return (
      <div style={{ marginTop: 10, color: colors.red, fontWeight: 600 }}>
        {t(key, {
          name: app.candidateDetails.firstName,
          date: meeting.at ? moment(meeting.at).format('DD/MM/YYYY HH:mm') : '',
        })}
      </div>
    );
  };

  const confirmMove = (stage: typeof app.availableStages[number]) => {
    // Interview and Trial are reached by offering one: the API moves the card
    // when the proposal goes out, so a closed popup leaves everything as it
    // was, meeting included.
    if (stage.type === 'interview') {
      setScheduleOpen(true);
      return;
    }
    if (stage.type === 'trial' && app.trialEnabled) {
      setTrialOpen(true);
      return;
    }
    Modal.confirm({
      title: t('DRAWER.ACTIONS.ADVANCE'),
      content: (
        <>
          <div>{t('DRAWER.ADVANCE_CONFIRM', { name: fullName, stage: stage.name })}</div>
          {meetingWarning(stage)}
        </>
      ),
      okText: t('DRAWER.ACTIONS.ADVANCE'),
      cancelText: t('COMMON.CANCEL'),
      onOk: () =>
        move.mutate(
          { id: app.id, payload: { pipelineStageId: stage.id } },
          {
            onSuccess: () => {
              if (stage.isHired) {
                setHireOpen(true);
                return;
              }
              message.success(t('DRAWER.ADVANCED_TO', { stage: stage.name }));
              closeAfterAction();
            },
            onError: (e) => message.error(apiErrorMessage(e, t('PIPELINE.MOVE_FAILED'))),
          },
        ),
    });
  };

  const stageSelect = (
    <Select
      className="stage-select"
      size="small"
      value={app.pipelineStageId}
      loading={move.isLoading}
      disabled={readOnly || move.isLoading}
      optionLabelProp="label"
      onChange={(stageId: string) => {
        const target = app.availableStages.find((s) => s.id === stageId);
        const current = app.availableStages.find((s) => s.id === app.pipelineStageId);
        // Same rule as the advance button: offering the meeting is what moves
        // the card into Interview or Trial.
        const perform = () => {
          if (target?.type === 'interview') {
            setScheduleOpen(true);
            return;
          }
          if (target?.type === 'trial' && app.trialEnabled) {
            setTrialOpen(true);
            return;
          }
          move.mutate(
            { id: app.id, payload: { pipelineStageId: stageId } },
            {
              onSuccess: () => {
                if (target?.isHired) setHireOpen(true);
              },
              onError: (e) => message.error(apiErrorMessage(e, t('PIPELINE.MOVE_FAILED'))),
            },
          );
        };
        // Rejecting goes through its own popup: it captures the reason and
        // asks whether the candidate should be told.
        if (target?.isRejected) {
          setRejectOpen(true);
          return;
        }
        // Going back to an earlier stage always asks for confirmation.
        if (target && current && target.order < current.order) {
          Modal.confirm({
            title: t('PIPELINE.MOVE_BACK_TITLE'),
            content: (
              <>
                <div>{t('PIPELINE.MOVE_BACK_CONFIRM', { name: fullName, stage: target.name })}</div>
                {meetingWarning(target)}
              </>
            ),
            okText: t('PIPELINE.MOVE_BACK_OK'),
            cancelText: t('COMMON.CANCEL'),
            onOk: perform,
          });
          return;
        }
        perform();
      }}
    >
      {app.availableStages.map((s) => {
        const content = (
          <>
            <span style={stageDotStyle(s.color)} />
            {s.name}
          </>
        );
        return (
          <Select.Option key={s.id} value={s.id} label={content}>
            {content}
          </Select.Option>
        );
      })}
    </Select>
  );

  const body = (
    <>
      <Tabs activeKey={tab} onChange={setTab}>
        <Tabs.TabPane tab={t('DRAWER.TABS.OVERVIEW')} key="overview">
          <OverviewTab app={app} />
        </Tabs.TabPane>
        <Tabs.TabPane tab={t('DRAWER.TABS.DOCUMENTS')} key="documents">
          <DocumentsTab app={app} onDownload={openDocument} />
        </Tabs.TabPane>
        <Tabs.TabPane tab={t('DRAWER.TABS.INTERVIEWS')} key="interviews">
          <InterviewsTab
            app={app}
            readOnly={readOnly}
            downloadingDoc={downloadInterviewDoc.isLoading}
            onDownloadDoc={downloadInterviewDocument}
            onCancel={setCancelInterviewId}
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab={t('DRAWER.TABS.REFERENCES')} key="references">
          <ReferencesTab
            app={app}
            readOnly={readOnly}
            onAdd={() => {
              setEditingRef(null);
              setRefModalOpen(true);
            }}
            onEdit={(ref) => {
              setEditingRef(ref);
              setRefModalOpen(true);
            }}
            onDelete={(referenceId) =>
              deleteReference.mutate(
                { id: app.id, referenceId },
                { onError: (e) => message.error(apiErrorMessage(e, t('COMMON.DELETE_ERROR'))) },
              )
            }
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab={t('DRAWER.TABS.EMAILS')} key="emails">
          <EmailsTab app={app} />
        </Tabs.TabPane>
        <Tabs.TabPane tab={t('DRAWER.TABS.NOTES')} key="notes">
          <NotesTab app={app} readOnly={readOnly} />
        </Tabs.TabPane>
        <Tabs.TabPane tab={t('DRAWER.TABS.TIMELINE')} key="timeline">
          <TimelineTab app={app} />
        </Tabs.TabPane>
      </Tabs>

      <RejectModal
        open={rejectOpen}
        applicationId={app.id}
        onClose={() => setRejectOpen(false)}
        onRejected={() => {
          setRejectOpen(false);
          closeAfterAction();
        }}
      />
      <CancelInterviewModal interviewId={cancelInterviewId} onClose={() => setCancelInterviewId(null)} />
      <EmailModal open={emailOpen} applicationId={app.id} onClose={() => setEmailOpen(false)} />

      <ScheduleInterviewModal
        visible={scheduleOpen}
        fromStageMove
        applicationId={app.id}
        onCancel={() => setScheduleOpen(false)}
        onProposed={closeAfterAction}
      />
      <ProposeTrialModal
        open={trialOpen}
        applicationId={app.id}
        availability={c.availability}
        availabilityNote={app.interviewAvailability}
        candidateName={fullName}
        jobTitle={app.jobTitle}
        onClose={() => setTrialOpen(false)}
        onProposed={closeAfterAction}
      />
      <HireToDepartmentModal
        open={hireOpen}
        candidate={c}
        applicationId={app.id}
        onClose={() => setHireOpen(false)}
        onHired={closeAfterAction}
      />
      <Modal
        visible={!!preview}
        onCancel={closePreview}
        destroyOnClose
        title={preview?.doc.name}
        width={720}
        centered
        bodyStyle={{ textAlign: 'center', maxHeight: 'calc(100vh - 220px)', overflow: 'auto' }}
        footer={[
          preview?.blob ? (
            <Button key="download" onClick={() => preview.blob && saveBlob(preview.blob, preview.doc.name)}>
              {t('COMMON.DOWNLOAD')}
            </Button>
          ) : null,
          <Button key="close" type="primary" onClick={closePreview}>
            {t('COMMON.CLOSE')}
          </Button>,
        ]}
      >
        {preview &&
          (isVideoDoc(preview.doc) ? (
            <video
              src={preview.url}
              controls
              autoPlay
              playsInline
              style={{ maxWidth: '100%', maxHeight: 'calc(100vh - 280px)', borderRadius: 12, background: '#10181f' }}
            />
          ) : isImageDoc(preview.doc) ? (
            <img
              src={preview.url}
              alt={preview.doc.name}
              style={{ maxWidth: '100%', maxHeight: 'calc(100vh - 280px)', objectFit: 'contain', borderRadius: 12 }}
            />
          ) : (
            <iframe
              src={preview.url}
              title={preview.doc.name}
              style={{ width: '100%', height: 'calc(100vh - 280px)', border: 'none' }}
            />
          ))}
      </Modal>
      <ReferenceModal
        visible={refModalOpen}
        applicationId={app.id}
        reference={editingRef}
        onClose={() => setRefModalOpen(false)}
      />
    </>
  );

  const latestNote = [...app.notes].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0];
  const currentStage = app.availableStages.find((st) => st.id === app.pipelineStageId);

  const detailRow = (label: string, value: React.ReactNode) => (
    <div className="detail-row">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value}</span>
    </div>
  );

  // The profile opens as a large centered popup: content on the left, the
  // decisions, day-to-day actions and key details in the right rail.
  return (
    <StyledProfileModal
      visible={open}
      onCancel={onClose}
      width={1200}
      style={{ maxWidth: '96vw' }}
      centered
      footer={null}
      title={
        <div className="modal-head">
          {header}
          <div className="head-right">
            {nav && (
              <span className="nav-cluster">
                <Button
                  className="nav-btn"
                  size="small"
                  icon={<Icon icon={['fas', 'arrow-left']} />}
                  disabled={!nav.onPrev}
                  onClick={nav.onPrev}
                />
                <span className="nav-label">{nav.label}</span>
                <Button
                  className="nav-btn"
                  size="small"
                  icon={<Icon icon={['fas', 'arrow-right']} />}
                  disabled={!nav.onNext}
                  onClick={nav.onNext}
                />
              </span>
            )}
            {stageSelect}
            {!readOnly && (
              <Dropdown
                trigger={['click']}
                overlay={
                  <Menu>
                    <Menu.Item key="email" onClick={() => setEmailOpen(true)}>
                      <Icon icon={['fas', 'envelope']} /> {t('DRAWER.ACTIONS.SEND_EMAIL')}
                    </Menu.Item>
                    <Menu.Item
                      key="pool"
                      onClick={() =>
                        addToPool.mutate(
                          { candidateId: c.id },
                          {
                            onSuccess: () => message.success(t('TALENT_POOL.ADDED')),
                            onError: (e) => message.error(apiErrorMessage(e, t('TALENT_POOL.ADD_ERROR'))),
                          },
                        )
                      }
                    >
                      <Icon icon={['far', 'star']} /> {t('TALENT_POOL.ADD_TO_POOL')}
                    </Menu.Item>
                    <Menu.Item key="convert" disabled={!canConvert} onClick={doConvert}>
                      <Tooltip title={convertHint}>
                        <span>
                          <Icon icon={['fas', 'user-plus']} /> {t('DRAWER.ACTIONS.CONVERT')}
                        </span>
                      </Tooltip>
                    </Menu.Item>
                    {!app.archivedAt && app.stage?.isRejected && (
                      <Menu.Item key="archive" onClick={doArchive}>
                        <Icon icon={['fas', 'trash-can']} /> {t('ARCHIVE.TOOLTIP')}
                      </Menu.Item>
                    )}
                  </Menu>
                }
              >
                <Button className="nav-btn" size="small" icon={<Icon icon={['fas', 'ellipsis']} />} />
              </Dropdown>
            )}
          </div>
        </div>
      }
    >
      <div className="modal-columns">
        <div className="modal-main">{body}</div>
        <div className="modal-rail">
          {!readOnly && (
            <>
              {advanceTargets.length > 0 && (
                <Dropdown
                  trigger={['click']}
                  overlay={
                    <Menu>
                      {advanceTargets.map((st) => (
                        <Menu.Item key={st.id} onClick={() => (st.isRejected ? setRejectOpen(true) : confirmMove(st))}>
                          <span style={stageDotStyle(st.color)} />
                          {st.name}
                        </Menu.Item>
                      ))}
                    </Menu>
                  }
                >
                  <Button className="advance-button rail-cta" loading={move.isLoading}>
                    {t('DRAWER.ACTIONS.ADVANCE')} <Icon icon={['fas', 'arrow-right']} className="advance-arrow" />
                  </Button>
                </Dropdown>
              )}
              <Button
                className="reject-button rail-cta"
                icon={<Icon icon={['fas', 'ban']} />}
                onClick={() => setRejectOpen(true)}
              >
                {t('DRAWER.ACTIONS.REJECT')}
              </Button>
            </>
          )}

          <div className="rail-section">
            <div className="rail-section-title">{t('DRAWER.DETAILS_TITLE')}</div>
            {detailRow(t('DRAWER.APPLIED_TO'), app.jobTitle || '—')}
            {detailRow(t('DRAWER.SOURCE'), <SourceTag source={app.source} detail={app.sourceDetail ?? undefined} />)}
            {currentStage && detailRow(t('DRAWER.STAGE'), currentStage.name)}
            {detailRow(t('DRAWER.EMAIL'), c.email)}
            {detailRow(t('DRAWER.PHONE'), c.phone || '—')}
            {applied?.isValid() && detailRow(t('DRAWER.APPLIED_DATE'), applied.format('LL'))}
          </div>

          {(availabilityGrid.length > 0 || app.interviewAvailability) && (
            <div className="rail-section">
              <div className="rail-section-title">{t('DRAWER.AVAILABILITY_TITLE')}</div>
              {availabilityGrid.length > 0 && (
                <div className="availability-mini">
                  <div className="availability-row head">
                    <span />
                    {AVAILABILITY_WEEKDAYS.map((d) => (
                      <span className="availability-day" key={d}>
                        {t(`PUBLIC.DAYS.${d.toUpperCase()}`).slice(0, 1)}
                      </span>
                    ))}
                  </div>
                  {AVAILABILITY_MOMENTS.map((m) => (
                    <div className="availability-row" key={m}>
                      <span className="availability-part" title={t(`PUBLIC.MOMENT_HOURS.${m.toUpperCase()}`)}>
                        {t(`PUBLIC.MOMENTS.${m.toUpperCase()}`)}
                      </span>
                      {AVAILABILITY_WEEKDAYS.map((d) => (
                        <span
                          key={`${d}_${m}`}
                          className={`availability-cell${availabilityGrid.includes(`${d}_${m}`) ? ' on' : ''}`}
                          title={`${t(`PUBLIC.DAYS.${d.toUpperCase()}`)} · ${t(
                            `PUBLIC.MOMENT_HOURS.${m.toUpperCase()}`,
                          )}`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              )}
              {app.interviewAvailability && <div className="availability-note">{app.interviewAvailability}</div>}
            </div>
          )}

          {app.trialInvitation && (
            <div className="rail-section">
              <div className="rail-section-title">{t('TRIAL.TITLE')}</div>
              {detailRow(t('COMMON.STATUS'), t(`TRIAL.STATUS.${app.trialInvitation.status.toUpperCase()}`))}
              {app.trialInvitation.chosenSlot &&
                detailRow(t('TRIAL.CHOSEN_SLOT'), moment(app.trialInvitation.chosenSlot).format('LLL'))}
              {!app.trialInvitation.chosenSlot &&
                app.trialInvitation.status === 'proposed' &&
                detailRow(
                  t('TRIAL.SLOTS_LABEL'),
                  app.trialInvitation.slots.map((sl) => moment(sl).format('L LT')).join(' · '),
                )}
              {app.trialInvitation.location && detailRow(t('INTERVIEWS.FORM.LOCATION'), app.trialInvitation.location)}
            </div>
          )}

          {cvDoc && cvUrl && (
            <div className="rail-section">
              <div className="rail-section-head">
                <span className="rail-section-title">{t('DRAWER.CV_TITLE')}</span>
                <span
                  className="see-all"
                  role="button"
                  tabIndex={0}
                  onClick={() => openDocument(cvDoc)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') openDocument(cvDoc);
                  }}
                >
                  {t('DRAWER.OPEN_DOC')}
                </span>
              </div>
              <iframe src={`${cvUrl}#toolbar=0`} title={cvDoc.name} className="cv-frame" />
            </div>
          )}

          {latestNote && (
            <div className="rail-section">
              <div className="rail-section-head">
                <span className="rail-section-title">{t('DRAWER.LAST_NOTE')}</span>
                <span
                  className="see-all"
                  role="button"
                  tabIndex={0}
                  onClick={() => setTab('notes')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setTab('notes');
                  }}
                >
                  {t('DRAWER.SEE_ALL')}
                </span>
              </div>
              <div className="note-card">
                <div className="note-head">
                  <span className="note-author">{latestNote.authorName}</span>
                  <span className="note-time">{moment(latestNote.createdAt).fromNow()}</span>
                </div>
                <div className="note-body">{latestNote.body}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </StyledProfileModal>
  );
};

const CandidateDrawer: React.FC<Props> = (props) =>
  props.application ? (
    <CandidateDrawerInner key={props.application.id} {...props} application={props.application} />
  ) : null;

// Header, promoted actions and footer chrome, per the Recrutement design.
const drawerChrome = css`
  .primary-actions {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 18px;
  }

  /* The one action that carries the work takes the room: Green Flash fill
     with dark text, per the design system CTA. */
  .cta-primary {
    flex: 1;
    height: 46px;
    border-radius: 12px;
    border: none;
    background: ${rc.green};
    color: ${rc.text};
    font-weight: 700;
    font-size: 15px;

    &:hover,
    &:focus {
      background: ${rc.greenHover};
      color: ${rc.text};
    }

    .anticon,
    svg {
      margin-right: 8px;
    }
  }

  .trial-button {
    height: 46px;
    border-radius: 12px;
    border: 1px solid ${rc.line};
    color: ${rc.text};
    font-weight: 700;

    .anticon,
    svg {
      margin-right: 8px;
    }

    &:hover,
    &:focus {
      border-color: ${rc.teal};
      color: ${rc.teal};
    }
  }

  .icon-btn {
    flex: 0 0 auto;
    width: 46px;
    height: 46px;
    border-radius: 14px;
    border: 1px solid ${rc.line};
    color: ${rc.text};
    display: inline-flex;
    align-items: center;
    justify-content: center;

    &:hover {
      border-color: ${rc.lineStrong};
      color: ${rc.teal};
    }
  }

  .drawer-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .reject-button {
    height: 46px;
    padding: 0 22px;
    border-radius: 12px;
    border: none;
    background: #fdecea;
    color: ${rc.red};
    font-weight: 700;

    .anticon,
    svg {
      margin-right: 8px;
    }

    &:hover,
    &:focus {
      background: #fbdcd7;
      color: ${rc.red};
    }
  }

  .availability-mini {
    margin-top: 2px;
  }

  .availability-row {
    display: grid;
    grid-template-columns: 62px repeat(7, 1fr);
    gap: 3px;
    align-items: center;
    margin-bottom: 3px;

    &.head {
      margin-bottom: 4px;
    }
  }

  .availability-day {
    font-size: 10px;
    color: ${rc.textFaint};
    text-align: center;
  }

  .availability-part {
    font-size: 11px;
    color: ${rc.textMuted};
  }

  .availability-cell {
    height: 16px;
    border-radius: 4px;
    background: ${rc.canvas};
    border: 1px solid ${rc.line};

    &.on {
      background: ${colors.green};
      border-color: ${colors.green};
    }
  }

  .availability-note {
    margin-top: 8px;
    font-size: 12px;
    color: ${rc.text};
    white-space: pre-wrap;
  }

  .advance-button {
    height: 46px;
    padding: 0 24px;
    border-radius: 14px;
    border: none;
    background: ${colors.green};
    color: #ffffff;
    font-weight: 700;

    &:hover,
    &:focus {
      background: #008c44;
      color: #ffffff;
    }
  }

  .advance-arrow {
    margin-left: 8px;
    font-size: 12px;
  }
`;

const StyledProfileModal = styled(Modal)`
  ${drawerChrome}
  .ant-modal-content {
    border-radius: 16px;
    overflow: hidden;
  }

  .ant-modal-header {
    padding: 20px 24px 14px;
    border-bottom: 1px solid ${rc.line};
  }

  .ant-modal-body {
    padding: 20px 24px;
    max-height: calc(100vh - 170px);
    overflow-y: auto;
  }

  .modal-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    padding-right: 34px;
  }

  .head-right {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
  }

  .nav-cluster {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .nav-label {
    color: ${rc.textMuted};
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
  }

  .nav-btn {
    border: 1px solid ${rc.line};
    border-radius: 8px;
    color: ${rc.text};
  }

  .modal-columns {
    display: flex;
    gap: 26px;
    align-items: flex-start;
  }

  .modal-main {
    flex: 1;
    min-width: 0;

    /* The design puts the tab content on a light canvas, each block reading
       as a white card on it. */
    .ant-tabs-content-holder {
      background: ${colors.blueExtraLight};
      margin: 0 0 -20px -24px;
      padding: 20px 24px 24px;
    }
  }

  .modal-rail {
    width: 300px;
    flex: none;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  @media (max-width: 900px) {
    .modal-columns {
      flex-direction: column;
    }

    .modal-rail {
      width: 100%;
    }
  }

  .rail-cta {
    width: 100%;
  }

  /* Every rail button shares the same height and radius; flex none stops
     the column from stretching or squeezing any of them. */
  .modal-rail .rail-cta {
    flex: none;
    height: 48px;
    border-radius: 12px;
  }

  .rail-section {
    border-top: 1px solid ${rc.line};
    padding-top: 16px;
  }

  .rail-section-title {
    font-size: 15px;
    font-weight: 800;
    color: ${rc.text};
    display: block;
    margin-bottom: 6px;
  }

  .rail-section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;

    .rail-section-title {
      margin-bottom: 0;
    }
  }

  .see-all {
    color: ${rc.teal};
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
  }

  .cv-frame {
    margin-top: 10px;
    width: 100%;
    height: 380px;
    border: 1px solid ${rc.line};
    border-radius: 12px;
    background: #ffffff;
  }

  .note-card {
    margin-top: 10px;
    background: ${colors.blueExtraLight};
    border-radius: 12px;
    padding: 12px 14px;
  }

  .note-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  .note-author {
    font-size: 13px;
    font-weight: 700;
    color: ${rc.text};
  }

  .note-time {
    font-size: 12px;
    color: ${rc.textFaint};
  }

  .note-body {
    margin-top: 4px;
    font-size: 13px;
    line-height: 1.5;
    color: ${rc.text};
    white-space: pre-wrap;
  }

  .detail-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 6px 0;
    font-size: 13px;
  }

  .detail-label {
    color: ${rc.textMuted};
    flex: none;
  }

  .detail-value {
    font-weight: 600;
    color: ${rc.text};
    text-align: right;
    word-break: break-word;
    min-width: 0;
  }

  .title-row {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .title-name {
    font-size: 21px;
    font-weight: 700;
    line-height: 1.2;
    color: ${rc.text};
  }

  .title-subtitle {
    color: ${rc.textMuted};
    font-size: 13.5px;
    font-weight: 400;
    margin-top: 3px;
  }

  .stage-select {
    min-width: 150px;
    .ant-select-selector {
      border-radius: 999px !important;
    }
  }

  /* Tabs per the design: quiet muted labels, the active one dark with a
     Green Flash underline. */
  .ant-tabs-top > .ant-tabs-nav {
    margin-bottom: 18px;

    &::before {
      border-bottom: 1px solid ${rc.line};
    }
  }

  .ant-tabs-tab {
    font-size: 15px;
    font-weight: 600;
    color: ${rc.textMuted};
    padding: 10px 2px;

    + .ant-tabs-tab {
      margin-left: 22px;
    }
  }

  .ant-tabs-tab.ant-tabs-tab-active .ant-tabs-tab-btn {
    color: ${rc.text};
  }

  .ant-tabs-ink-bar {
    background: ${rc.green};
    height: 3px !important;
    border-radius: 3px;
  }

  .toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    padding-bottom: 14px;
    margin-bottom: 4px;
    border-bottom: 1px solid ${colors.greyLight};
  }

  .toolbar-spacer {
    flex: 1;
  }
`;

export default CandidateDrawer;
