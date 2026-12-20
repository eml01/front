import { Button, Collapse, Input, message } from 'antd';
import Axios from 'axios';
import React, { forwardRef, useImperativeHandle, useState } from 'react';
import styled from 'styled-components';

interface IAccountNote {
  id: number;
  note: string;
  created_at: string | null;
  author_email: string | null;
}

interface Props {
  className?: string;
  accountId: string;
  notes: IAccountNote[];
  onNotesUpdated: (notes: IAccountNote[]) => void;
}

export interface NotesRef {
  getNoteAndClear: () => string;
}

const Notes = forwardRef<NotesRef, Props>(({ className, accountId, notes, onNotesUpdated }, ref) => {
  const [newNote, setNewNote] = useState('');
  const [saving, setSaving] = useState(false);

  useImperativeHandle(ref, () => ({
    getNoteAndClear: () => {
      const value = newNote.trim();
      if (value) setNewNote('');
      return value;
    },
  }));

  const handleAddNote = () => {
    if (!newNote.trim()) {
      message.warning('Please enter a note');
      return;
    }
    setSaving(true);
    Axios.patch(
      `${process.env.REACT_APP_API_URL}/v3/super-admin/accounts/${accountId}`,
      {
        accountNote: newNote.trim(),
      },
      {
        params: {
          departmentId: window.location.pathname.split('/').pop(),
        },
      },
    )
      .then(({ data }) => {
        onNotesUpdated(data.accountNotes || []);
        setNewNote('');
        message.success('Note added');
      })
      .catch(() => {
        message.error('Failed to add note');
      })
      .finally(() => {
        setSaving(false);
      });
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-BE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className={`${className} card-shadow`}>
      <h3>Internal notes</h3>
      <div className="notes-add">
        <Input.TextArea
          rows={3}
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          placeholder="Write a new note..."
          onPressEnter={(e) => {
            if (e.ctrlKey || e.metaKey) {
              handleAddNote();
            }
          }}
        />
        <Button
          type="primary"
          loading={saving}
          onClick={handleAddNote}
          style={{ marginTop: 8, alignSelf: 'flex-end' }}
          size="middle"
        >
          Add note
        </Button>
      </div>
      {notes.length > 0 && (
        <div className="notes-list">
          <div className="note-item">
            <div className="note-dot" />
            <div className="note-content">
              <div className="note-meta">
                <span className="note-author">{notes[0].author_email || 'Unknown'}</span>
                <span className="note-date">{formatDate(notes[0].created_at)}</span>
              </div>
              <div className="note-text">{notes[0].note}</div>
            </div>
          </div>
          {notes.length > 1 && (
            <Collapse ghost className="notes-collapse">
              <Collapse.Panel
                key="older"
                header={
                  <span className="collapse-header">
                    {notes.length - 1} older note{notes.length > 2 ? 's' : ''}
                  </span>
                }
              >
                {notes.slice(1).map((note) => (
                  <div key={note.id} className="note-item">
                    <div className="note-dot" />
                    <div className="note-content">
                      <div className="note-meta">
                        <span className="note-author">{note.author_email || 'Unknown'}</span>
                        <span className="note-date">{formatDate(note.created_at)}</span>
                      </div>
                      <div className="note-text">{note.note}</div>
                    </div>
                  </div>
                ))}
              </Collapse.Panel>
            </Collapse>
          )}
        </div>
      )}
    </div>
  );
});

export default styled(Notes)`
  padding: 20px;
  background: #fff;
  border-radius: 12px;

  h3 {
    margin-bottom: 16px;
  }

  .notes-add {
    display: flex;
    flex-direction: column;
    margin-bottom: 16px;

    textarea {
      border-radius: 10px;
      border: 1px solid #e8e8e8;
      padding: 12px;
      font-size: 13px;
      resize: none;
      transition: border-color 0.2s;

      &:focus {
        border-color: #b5d8c7;
        box-shadow: 0 0 0 2px rgba(0, 166, 81, 0.08);
      }
    }

    .ant-btn-primary {
      border-radius: 8px;
      background: #00a651;
      border-color: #00a651;
    }
  }

  .notes-list {
    display: flex;
    flex-direction: column;
    gap: 0;
  }

  .note-item {
    display: flex;
    align-items: flex-start;
    padding: 12px 0;
    border-top: 1px solid #f3f3f3;

    &:first-child {
      border-top: none;
    }
  }

  .note-dot {
    width: 8px;
    height: 8px;
    min-width: 8px;
    border-radius: 50%;
    background: #c5e8d5;
    margin-top: 6px;
    margin-right: 12px;
  }

  .note-content {
    flex: 1;
    min-width: 0;
  }

  .note-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
    flex-wrap: wrap;
  }

  .note-author {
    font-size: 12px;
    font-weight: 600;
    color: #5a6a7a;
    background: #eef4f8;
    padding: 1px 8px;
    border-radius: 6px;
  }

  .note-date {
    font-size: 11px;
    color: #a0aab4;
  }

  .note-text {
    font-size: 13px;
    color: #3a4550;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .notes-collapse {
    .ant-collapse-header {
      padding: 8px 0 !important;
    }

    .ant-collapse-content-box {
      padding: 0 !important;
    }

    .collapse-header {
      font-size: 12px;
      color: #8a95a0;
      font-weight: 500;
    }
  }
`;
