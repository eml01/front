import React, { useMemo } from 'react';
import moment from 'moment';
import { Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/icon/Icon';
import { CandidateAvatar, ConsentBadge, SourceTag, StageTag } from '@/pages/app/team/recruitment/components';
import type { IconProp } from '@fortawesome/fontawesome-svg-core';
import type { ColumnsType } from 'antd/es/table';
import type { Application, CandidateAttachments } from '@/pages/app/team/recruitment/types';

// Same three icons the candidate saw on the form they filled in.
const ATTACHMENTS: { key: keyof CandidateAttachments; icon: IconProp; label: string }[] = [
  { key: 'cv', icon: ['fas', 'file-lines'], label: 'CANDIDATES.ATTACHMENT_CV' },
  { key: 'photo', icon: ['fas', 'camera'], label: 'CANDIDATES.ATTACHMENT_PHOTO' },
  { key: 'video', icon: ['fas', 'video'], label: 'CANDIDATES.ATTACHMENT_VIDEO' },
];

export const useCandidateColumns = (): ColumnsType<Application> => {
  const { t } = useTranslation('recruitment');
  return useMemo<ColumnsType<Application>>(
    () => [
      {
        title: t('CANDIDATES.COL_CANDIDATE'),
        key: 'candidate',
        render: (_: unknown, application: Application) => {
          const { candidateDetails: c } = application;
          // Name over a quieter second line, as in the design: the identity
          // reads first, the context is there without competing for attention.
          return (
            <span className="candidate-cell">
              <CandidateAvatar name={`${c.firstName} ${c.lastName}`} size={32} />
              <span className="candidate-identity">
                <span className="candidate-name">
                  {c.firstName} {c.lastName}
                </span>
                {c.email && <span className="candidate-sub">{c.email}</span>}
              </span>
            </span>
          );
        },
      },
      {
        title: t('CANDIDATES.COL_JOB'),
        key: 'job',
        // Secondary on a phone: the recruiter usually filters by offer first.
        responsive: ['lg'],
        render: (_: unknown, a: Application) => a.jobTitle,
      },
      {
        title: t('CANDIDATES.COL_STAGE'),
        key: 'stage',
        render: (_: unknown, application: Application) =>
          application.stage ? (
            <StageTag name={application.stage.name} color={application.stage.color} type={application.stage.type} />
          ) : (
            '—'
          ),
      },
      {
        title: t('CANDIDATES.COL_SOURCE'),
        key: 'source',
        responsive: ['lg'],
        render: (_: unknown, application: Application) => <SourceTag source={application.source} />,
      },
      {
        title: t('CANDIDATES.COL_APPLIED'),
        key: 'applied',
        // Only what the candidate actually sent gets an icon: three greyed
        // placeholders on every row would be noise, and the answer the
        // recruiter wants ("is there a CV to read?") is the presence itself.
        render: (_: unknown, application: Application) => {
          const attachments = application.candidateDetails?.attachments;
          return (
            <span className="applied-cell">
              <span>{moment(application.appliedAt).fromNow()}</span>
              {attachments && (
                <span className="applied-attachments">
                  {ATTACHMENTS.filter(({ key }) => attachments[key]).map(({ key, icon, label }) => (
                    <Tooltip key={key} title={t(label)}>
                      <span className="applied-attachment">
                        <Icon icon={icon} />
                      </span>
                    </Tooltip>
                  ))}
                </span>
              )}
            </span>
          );
        },
      },
      {
        title: t('CANDIDATES.COL_CONSENT'),
        key: 'consent',
        responsive: ['xl'],
        render: (_: unknown, application: Application) => {
          const { candidateDetails: c } = application;
          return <ConsentBadge processing={c.consentApplicationProcessing} talentPool={c.consentTalentPool} />;
        },
      },
    ],
    [t],
  );
};
