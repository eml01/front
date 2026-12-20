import { DownloadOutlined, FileOutlined } from '@ant-design/icons';
import moment from 'moment';
import React from 'react';
import styled from 'styled-components';
import AudioPlayer from './AudioPlayer';
import { FileItem as FileItemType } from './types';

const FileItemContainer = styled.div`
  display: flex;
  align-items: center;
  padding: 12px;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  margin-bottom: 8px;
  background: #fafafa;
  transition: all 0.2s;
`;

const FileItemLink = styled.a`
  display: flex;
  align-items: center;
  padding: 12px;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  margin-bottom: 8px;
  background: #fafafa;
  cursor: pointer;
  text-decoration: none;
  color: inherit;
  transition: all 0.2s;

  &:hover {
    background: #f0f0f0;
    border-color: #d9d9d9;
    transform: translateY(-1px);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  }
`;

const FileIconWrapper = styled.div`
  margin-right: 12px;
  font-size: 24px;
  color: #666;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
`;

const FileThumbnail = styled.img`
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 4px;
  margin-right: 12px;
`;

const FileInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const FileName = styled.div`
  font-weight: 500;
  font-size: 14px;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const FileDetails = styled.div`
  font-size: 12px;
  color: #8e8e93;
`;

const DownloadIcon = styled.div`
  margin-left: 12px;
  color: #52c41a;
  font-size: 20px;
`;

interface FileItemProps {
  file: FileItemType;
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

const FileItem: React.FC<FileItemProps> = ({ file }) => {
  // Audio files should play inline, not download
  if (file.isAudio) {
    return (
      <FileItemContainer>
        <div style={{ flex: 1 }}>
          <FileName>{file.name}</FileName>
          <FileDetails style={{ marginBottom: 8 }}>
            {formatFileSize(file.size)} • {file.senderName} • {moment(file.createdAt).format('MMM DD, YYYY')}
          </FileDetails>
          <AudioPlayer src={file.url} fileName={file.name} />
        </div>
      </FileItemContainer>
    );
  }

  return (
    <FileItemLink href={file.url} target="_blank" rel="noopener noreferrer">
      {file.isImage ? (
        <FileThumbnail src={file.url} alt={file.name} />
      ) : (
        <FileIconWrapper>
          <FileOutlined />
        </FileIconWrapper>
      )}
      <FileInfo>
        <FileName>{file.name}</FileName>
        <FileDetails>
          {formatFileSize(file.size)} • {file.senderName} • {moment(file.createdAt).format('MMM DD, YYYY')}
        </FileDetails>
      </FileInfo>
      <DownloadIcon>
        <DownloadOutlined />
      </DownloadIcon>
    </FileItemLink>
  );
};

export default FileItem;
