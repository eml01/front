import Icon from '@/components/icon/Icon';
import {
  faFile,
  faFileLines,
  faFilePdf,
  faFileZipper,
  faImage,
  faVideo,
  faVolumeHigh,
} from '@fortawesome/free-solid-svg-icons';
import React from 'react';
import { getFileType } from './utils';

export const getFileIcon = (filename: string, type?: 'contract' | 'document') => {
  if (type === 'contract') {
    return faFileLines;
  }
  
  if (type === 'document') {
    return faFile;
  }

  const fileType = getFileType(filename);
  const extension = filename.split('.').pop()?.toLowerCase() || '';

  switch (fileType) {
    case 'PDF':
      return faFilePdf;
    case 'Image':
      return faImage;
    case 'Vidéo':
      return faVideo;
    case 'Audio':
      return faVolumeHigh;
    case 'Document':
      return faFile;
    default:
      // Check for zip files
      if (extension === 'zip' || extension === 'rar' || extension === '7z') {
        return faFileZipper;
      }
      return faFile;
  }
};

export const FileIcon: React.FC<{ filename: string; type?: 'contract' | 'document' }> = ({ filename, type }) => {
  const icon = getFileIcon(filename, type);
  return <Icon icon={icon} />;
};

