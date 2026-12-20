import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { Button, Modal, Tooltip } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { deleteDocument } from '../api';
import { V4Document } from '../types/documents.types';

interface Props {
  className?: string;
  document: V4Document;
}

const DeleteDocument: React.FC<Props> = ({ className, document }) => {
  const { t } = useTranslation();

  const { mutate, isLoading: loading } = useMutation({
    mutationKey: ['delete-document', document.id],
    mutationFn: () => deleteDocument(document.id),
    onSuccess: () => client.invalidateQueries({ queryKey: ['get-documents'] }),
  });

  const onWantToDeleteDocument = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('documents.documents.delete-document-confirmation.title', { name: document.title }),
      icon: null,
      content: (
        <span
          dangerouslySetInnerHTML={{
            __html: t('documents.documents.delete-document-confirmation.content', { name: document.title }),
          }}
        ></span>
      ),
      maskClosable: true,
      okText: t('general.delete'),
      onOk: () => {
        mutate();
      },
    });
  };

  return (
    <div className={className}>
      <Tooltip title={t('documents.documents.delete-document')}>
        <Button type="primary" className="action" danger onClick={onWantToDeleteDocument} loading={loading}>
          <i className="icon-trash-empty" />
        </Button>
      </Tooltip>
    </div>
  );
};

export default styled(DeleteDocument)``;
