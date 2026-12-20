import { Button, Tooltip } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { V4DocumentTemplate } from '../types/document-templates.types';

interface Props {
  className?: string;
  file: V4DocumentTemplate['file'];
}

const DownloadDocumentTemplate: React.FC<Props> = ({ className, file }) => {
  const { t } = useTranslation();

  const onDownloadDocumentTemplate = () => {
    if (!file) return;
    window.open(file, '_blank');
  };

  return (
    <div className={className}>
      <Tooltip title={t('documents.documents.templates.download-document-template')}>
        <Button type="ghost" className="action" disabled={!file} onClick={onDownloadDocumentTemplate}>
          <i className="icon-download" />
        </Button>
      </Tooltip>
    </div>
  );
};

export default styled(DownloadDocumentTemplate)``;
