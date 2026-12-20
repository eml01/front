import Icon from '@/components/icon/Icon';
import { ApplicationProfile } from '@/pages/app/team/recruitment/types';
import { useAddNote, useDeleteNote } from '@/pages/app/team/recruitment/hooks/useApplications';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import { Button, message } from 'antd';
import DOMPurify from 'dompurify';
import moment from 'moment';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import CandidateAvatar from '../../CandidateAvatar';
import IconAction from '../../IconAction';
import RichTextEditor from '../../RichTextEditor';
import { TabPaneStyled } from './drawerTabShared';

export const NotesTab: React.FC<{ app: ApplicationProfile; readOnly?: boolean }> = ({ app, readOnly }) => {
  const { t } = useTranslation('recruitment');
  const addNote = useAddNote();
  const deleteNote = useDeleteNote();
  const [draft, setDraft] = useState('');
  const onError = (e: unknown) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));

  const submit = () => {
    if (!draft.trim()) {
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    addNote.mutate(
      { candidateId: app.candidateId, payload: { content: draft.trim(), applicationId: app.id } },
      {
        onSuccess: () => setDraft(''),
        onError,
      },
    );
  };

  return (
    <NotesTabStyled>
      {!readOnly && (
        <div className="note-composer">
          {/* react-quill is controlled: it rewrites the editor whenever `value`
              differs from what is in it, so the value has to be the draft. A
              constant here wiped every keystroke as it was typed. */}
          <RichTextEditor value={draft} onChange={setDraft} minHeight={120} />
          <div className="note-composer-actions">
            <Button type="primary" onClick={submit} loading={addNote.isLoading}>
              {t('COMMON.ADD')}
            </Button>
          </div>
        </div>
      )}
      {app.notes.length === 0 && <div className="empty-hint">{t('DRAWER.EMPTY.NOTES')}</div>}
      {app.notes.map((n) => (
        <div className="note-row" key={n.id}>
          <CandidateAvatar name={n.authorName || '?'} size={34} />
          <div className="flex1">
            <div className="note-head">
              <span className="note-author">{n.authorName}</span>
              <span className="note-time">{moment(n.createdAt).fromNow()}</span>
            </div>
            <div
              className="note-body"
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(n.body, { USE_PROFILES: { html: true } }) }}
            />
          </div>
          {!readOnly && (
            <IconAction
              title={t('COMMON.DELETE')}
              icon={<Icon icon={['fas', 'trash-can']} />}
              danger
              onClick={() => deleteNote.mutate({ candidateId: app.candidateId, noteId: n.id }, { onError })}
            />
          )}
        </div>
      ))}
    </NotesTabStyled>
  );
};

const NotesTabStyled = styled(TabPaneStyled)`
  .note-composer {
    margin-bottom: 18px;
    padding-bottom: 18px;
    border-bottom: 1px solid ${rc.line};
  }

  .note-composer-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 10px;

    .ant-btn-primary {
      background: ${rc.teal};
      border-color: ${rc.teal};
      border-radius: 12px;
      height: 40px;
      padding: 0 22px;
      font-weight: 700;
    }
  }

  .note-head {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }

  .note-author {
    font-size: 13.5px;
    font-weight: 700;
    color: ${rc.text};
  }

  .note-time {
    font-size: 13.5px;
    color: ${rc.textFaint};
  }

  .note-body {
    word-break: break-word;

    p {
      margin: 0 0 4px;
    }
    p:last-child {
      margin-bottom: 0;
    }
    ul,
    ol {
      margin: 0 0 4px;
      padding-left: 20px;
    }
  }

  .note-row {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;
    align-items: flex-start;

    .note-body {
      color: ${rc.textBody};
      font-size: 13.5px;
      line-height: 1.55;
      margin-top: 2px;
    }
  }
`;
