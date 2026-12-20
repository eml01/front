import React, { useEffect, useState } from 'react';
import { Editor } from 'react-draft-wysiwyg';
import { EditorState, RawDraftContentState, convertFromRaw, convertToRaw } from 'draft-js';
import 'react-draft-wysiwyg/dist/react-draft-wysiwyg.css';
import styled from 'styled-components';
import { Button, message, Spin } from 'antd';
import Axios from 'axios';
import { IUser } from '@/types/user.model';
import { useTranslation } from 'react-i18next';

interface Props {
  className?: string;
  user?: IUser;
  departmentId?: string;
}

const Notes: React.FC<Props> = ({ className, user, departmentId }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [editorState, setEditorState] = useState(EditorState.createEmpty());
  const [contentState, setContentState] = useState({});
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    setEditorState(EditorState.createEmpty());
    if (!user?.recordId) {
      return;
    }

    let mounted = true;
    const cancelTokenSource = Axios.CancelToken.source();
    setLoading(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/notes`, {
      params: {
        departmentId,
      },
      cancelToken: cancelTokenSource.token,
    })
      .then(({ data }) => {
        if (mounted) {
          const { notes } = data;
          if (notes) {
            const content = JSON.parse(notes);
            const convertedState = convertFromRaw(content as any);
            const editorState = EditorState.createWithContent(convertedState);
            setEditorState(editorState);
          }
          setLoading(false);
        }
      })
      .catch((error) => {
        if (!Axios.isCancel(error)) {
          console.error(error);
        }
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, [user]);

  const onSave = () => {
    setIsSaving(true);
    Axios.put(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/notes`, {
      departmentId,
      notes: JSON.stringify(convertToRaw(editorState.getCurrentContent())),
    })
      .then(() => {
        setIsSaving(false);
        setFormHasChanged(false);
      })
      .catch((error) => {
        message.error(t('NOTES.MESSAGE_SAVING_ERROR'));
        setIsSaving(false);
        console.log(error);
      });
  };

  const onReset = () => {
    console.log('onReset');
  };

  const onContentStateChange = (contentState: any) => {
    setFormHasChanged(true);
    setContentState(contentState);
  };

  return (
    <div className={className}>
      {!loading ? (
        <React.Fragment>
          <Editor
            editorState={editorState}
            initialContentState={contentState as RawDraftContentState}
            toolbar={{
              options: ['inline', 'fontSize', 'list', 'textAlign', 'history', 'emoji', 'colorPicker'],
              inline: {
                options: ['bold', 'italic', 'underline', 'strikethrough'],
              },
            }}
            toolbarClassName="toolbarClassName"
            wrapperClassName="card-shadow"
            editorClassName="editorClassName"
            onEditorStateChange={setEditorState}
            onContentStateChange={onContentStateChange}
          />
          <div className={`actions ${formHasChanged ? 'active' : ''}`}>
            <Button size="large" type="primary" onClick={onSave} loading={isSaving} style={{ marginRight: '10px' }}>
              {t('GLOBAL.SAVE')}
            </Button>
            <Button size="large" type="default" className="grey" onClick={onReset}>
              {t('GLOBAL.CANCEL')}
            </Button>
          </div>
        </React.Fragment>
      ) : (
        <Spin spinning={true} />
      )}
    </div>
  );
};

const NotesStyled = styled(Notes)`
  .toolbarClassName {
    background-color: white;
  }
  .card-shadow {
    padding: 0;
    margin-bottom: 40px;
  }
  .editorClassName {
    padding: 20px;
    min-height: 100px;
  }

  .actions {
    position: fixed;
    width: calc(100vw - 740px);
    background: white;
    bottom: -80px;
    margin: 0;
    margin-left: -20px;
    display: flex;
    box-shadow: 0 -5px 20px rgba(0, 0, 0, 0.15);
    padding: 10px;
    border-radius: 3px 3px 0 0;
    transition: bottom 0.2s;
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 2;

    &.active {
      transition-timing-function: ease-in;
      bottom: 0px;
    }
  }
`;

export default NotesStyled;
