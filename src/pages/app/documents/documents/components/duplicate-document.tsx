import { Button, Modal, Tooltip } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { V4Document } from '../types/documents.types';

interface Props {
  className?: string;
  document: V4Document;
}

const DuplicateDocument: React.FC<Props> = ({ className, document }) => {
  const { t } = useTranslation();
  const history = useHistory();

  const onWantToDuplicateDocument = () => {
    Modal.confirm({
      className: 'modal-constraints',
      title: t('documents.documents.duplicate-document-confirmation.title', { name: document.title }),
      icon: null,
      content: t('documents.documents.duplicate-document-confirmation.content', { name: document.title }),
      maskClosable: true,
      okText: t('general.duplicate'),
      onOk: () => {
        // The duplicate is NOT created yet: open the new-document form
        // pre-filled from this document (fields + zones) so nothing is
        // persisted until the user saves.
        history.push('/app/documents/documents/new', { duplicateFromId: document.id });
      },
    });
  };

  return (
    <div className={className}>
      <Tooltip title={t('documents.documents.duplicate-document')}>
        <Button type="ghost" className="action" onClick={onWantToDuplicateDocument}>
          <i className="icon-clone" />
        </Button>
      </Tooltip>
    </div>
  );
};

export default styled(DuplicateDocument)``;
