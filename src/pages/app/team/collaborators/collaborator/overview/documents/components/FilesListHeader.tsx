import { UploadOutlined } from '@ant-design/icons';
import { Button, Upload } from 'antd';
import { RcFile } from 'antd/es/upload/interface';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  onUpload: (files: RcFile[]) => void;
  loading?: boolean;
  accept?: string;
  showUpload?: boolean;
}

const FilesListHeader: React.FC<Props> = ({ className, onUpload, loading, accept, showUpload = true }) => {
  const { t } = useTranslation();

  const beforeUpload = (file: RcFile, files: RcFile[]) => {
    onUpload(files);
    return false;
  };

  return (
    <header className={className}>
      {showUpload && (
        <div className="right">
          <Upload multiple beforeUpload={beforeUpload} showUploadList={false} maxCount={5} accept={accept}>
            <Button type="primary" loading={loading}>
              <UploadOutlined />
              <span>{t('GLOBAL.UPLOAD')}</span>
            </Button>
          </Upload>
        </div>
      )}
    </header>
  );
};

export default styled(FilesListHeader)`
  display: flex;
  align-items: center;
  justify-content: flex-end !important;
`;
