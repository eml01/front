import Icon from '@/components/icon/Icon';
import { CandidateAvatar, Chip, ConfirmDelete, Panel } from '@/pages/app/team/recruitment/components';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import { TalentPoolEntry } from '@/pages/app/team/recruitment/types';
import { Button } from 'antd';
import moment from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  entry: TalentPoolEntry;
  onOpen: (entry: TalentPoolEntry) => void;
  onAttach: (entry: TalentPoolEntry) => void;
  onRemove: (candidateId: string) => void;
  className?: string;
};

const TalentCard: React.FC<Props> = ({ entry, onOpen, onAttach, onRemove, className }) => {
  const { t } = useTranslation('recruitment');

  // Only facts the entry actually carries: the design's shift counts and
  // availability chips have no field behind them yet.
  const facts: { label: string; value: string }[] = [];
  if (entry.originalJobTitle) {
    facts.push({ label: t('TALENT_POOL.COL_APPLIED_FOR'), value: entry.originalJobTitle });
  }
  facts.push({ label: t('TALENT_POOL.COL_ADDED'), value: moment(entry.createdAt).fromNow() });
  if (entry.addedByName) {
    facts.push({ label: t('TALENT_POOL.COL_ADDED_BY'), value: entry.addedByName });
  }

  return (
    <Panel padding={18} className={className}>
      {/* The whole informative area opens the candidate detail; only the
          action buttons below stay out of the click zone. */}
      <div className="card-body" onClick={() => onOpen(entry)}>
        <div className="card-head">
          <CandidateAvatar name={entry.candidateName} size={36} />
          <div className="card-identity">
            <div className="card-name">{entry.candidateName}</div>
            {entry.originalAppliedAt && (
              <div className="card-role">{moment(entry.originalAppliedAt).format('DD MMM YYYY')}</div>
            )}
          </div>
        </div>

        {entry.spokenLanguages.length > 0 && (
          <div className="card-tags">
            {entry.spokenLanguages.map((lang) => (
              <Chip key={lang}>{lang.toUpperCase()}</Chip>
            ))}
          </div>
        )}

        <div className="card-facts">
          {facts.map((fact) => (
            <div className="fact-row" key={fact.label}>
              <span className="fact-label">{fact.label}</span>
              <span className="fact-value">{fact.value}</span>
            </div>
          ))}
        </div>

        {entry.notes && <div className="card-notes">{entry.notes}</div>}
      </div>

      <div className="card-actions">
        <Button className="attach-button" type="primary" onClick={() => onAttach(entry)}>
          {t('TALENT_POOL.ATTACH_TO_JOB')}
        </Button>
        <ConfirmDelete okText={t('TALENT_POOL.REMOVE')} onConfirm={() => onRemove(entry.candidateId)}>
          <Button className="remove-button" icon={<Icon icon={['fas', 'trash-can']} />} />
        </ConfirmDelete>
      </div>
    </Panel>
  );
};

const TalentCardStyled = styled(TalentCard)`
  display: flex;
  flex-direction: column;

  .card-body {
    cursor: pointer;
  }

  .card-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .card-identity {
    min-width: 0;
  }

  .card-name {
    font-size: 14px;
    font-weight: 600;
    color: ${rc.text};
    line-height: 1.25;
  }

  .card-role {
    font-size: 12px;
    color: ${rc.textMuted};
    line-height: 1.25;
  }

  .card-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 12px;
  }

  .card-facts {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid ${rc.line};
  }

  .fact-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 3px 0;
  }

  .fact-label {
    font-size: 12px;
    color: ${rc.textMuted};
  }

  .fact-value {
    font-size: 12px;
    font-weight: 600;
    color: ${rc.text};
    text-align: right;
  }

  .card-notes {
    margin-top: 10px;
    font-size: 12px;
    color: ${rc.textMuted};
    line-height: 1.5;
  }

  .card-actions {
    display: flex;
    gap: 8px;
    margin-top: 16px;
  }

  .attach-button {
    flex: 1;
  }
`;

export default TalentCardStyled;
