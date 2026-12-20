import { AudioOutlined, FileImageOutlined, FileOutlined } from '@ant-design/icons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import FileItemComponent from './FileItem';
import { FileItem } from './types';

const FilesSection = styled.div`
  margin-bottom: 24px;
`;

interface FilesTabProps {
  files: FileItem[];
}

const FilesTab: React.FC<FilesTabProps> = ({ files }) => {
  const { t } = useTranslation();
  const images = files.filter((f) => f.isImage);
  const audioFiles = files.filter((f) => f.isAudio);
  const documents = files.filter((f) => !f.isImage && !f.isAudio);

  return (
    <div>
      {images.length > 0 && (
        <FilesSection>
          <h4 style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
            <FileImageOutlined style={{ marginRight: '8px' }} />
            {t('CONVERSATIONS.FILES.IMAGES')} ({images.length})
          </h4>
          {images.map((file, index) => (
            <FileItemComponent key={`img-${index}`} file={file} />
          ))}
        </FilesSection>
      )}

      {audioFiles.length > 0 && (
        <FilesSection>
          <h4 style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
            <AudioOutlined style={{ marginRight: '8px' }} />
            {t('CONVERSATIONS.AUDIO.VOICE_MESSAGE')}s ({audioFiles.length})
          </h4>
          {audioFiles.map((file, index) => (
            <FileItemComponent key={`audio-${index}`} file={file} />
          ))}
        </FilesSection>
      )}

      {documents.length > 0 && (
        <FilesSection>
          <h4 style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
            <FileOutlined style={{ marginRight: '8px' }} />
            {t('CONVERSATIONS.FILES.DOCUMENTS')} ({documents.length})
          </h4>
          {documents.map((file, index) => (
            <FileItemComponent key={`doc-${index}`} file={file} />
          ))}
        </FilesSection>
      )}

      {files.length === 0 && (
        <div style={{ textAlign: 'center', color: '#666', padding: '40px 0' }}>{t('CONVERSATIONS.FILES.NO_FILES')}</div>
      )}
    </div>
  );
};

export default FilesTab;
