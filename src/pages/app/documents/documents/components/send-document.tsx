import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { Button, message, Modal, Tooltip } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { sendDocument } from '../api';
import { V4Document } from '../types/documents.types';

interface Props {
  className?: string;
  document: V4Document;
}

const SendDocument: React.FC<Props> = ({ className, document }) => {
  const { t } = useTranslation();

  const { mutate, isLoading: loading } = useMutation({
    mutationKey: ['send-document', document.id],
    mutationFn: () => sendDocument(document.id),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-documents'] });
      message.success(t('documents.documents.document-sent'));
    },
  });

  const onWantToSendDocument = () => {
    Modal.confirm({
      className: 'modal-constraints',
      title: t('documents.documents.send-document-confirmation.title', { name: document.title }),
      icon: null,
      content: t('documents.documents.send-document-confirmation.content', { name: document.title }),
      maskClosable: true,
      okText: t('general.send'),
      onOk: () => {
        mutate();
      },
    });
  };

  return (
    <div className={className}>
      <Tooltip title={t('documents.documents.send-document')}>
        <Button type="ghost" className="action" onClick={onWantToSendDocument} loading={loading}>
          <i className="icon-paper-plane-empty" />
        </Button>
      </Tooltip>
    </div>
  );
};

export default styled(SendDocument)``;
