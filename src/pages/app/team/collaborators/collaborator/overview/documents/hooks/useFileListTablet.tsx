import { useAppState } from '@/hooks/use-app-state';
import { Button, Popconfirm, Tooltip } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const getFileType = (filename: string): string => {
  if (!filename) return 'Autre';

  const extension = filename.split('.').pop()?.toLowerCase() || '';

  // PDF
  if (extension === 'pdf') {
    return 'PDF';
  }

  // Images
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'ico', 'tiff', 'tif'];
  if (imageExtensions.includes(extension)) {
    return 'Image';
  }

  // Videos
  const videoExtensions = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm', 'mkv', 'm4v', '3gp', 'ogv'];
  if (videoExtensions.includes(extension)) {
    return 'Vidéo';
  }

  // Audio
  const audioExtensions = ['mp3', 'wav', 'flac', 'aac', 'ogg', 'wma', 'm4a', 'opus'];
  if (audioExtensions.includes(extension)) {
    return 'Audio';
  }

  // Documents (xlsx, csv, docx, doc)
  const documentExtensions = ['xlsx', 'xls', 'csv', 'docx', 'doc', 'ppt', 'pptx', 'odt', 'ods'];
  if (documentExtensions.includes(extension)) {
    return 'Document';
  }

  return 'Autre';
};

export const useFileListTablet = (loadingFileDelete: string, onDelete: (fileId: string) => void) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { users } = useAppState();

  useEffect(() => {
    setColumns([
      {
        title: 'ID',
        dataIndex: 'id',
      },
      {
        title: t('GLOBAL.FILE_NAME'),
        dataIndex: 'filename',
      },
      {
        title: 'File type',
        dataIndex: 'filename',
        render: (filename: string) => {
          return getFileType(filename);
        },
      },
      {
        title: t('GLOBAL.UPLOADED_BY'),
        dataIndex: 'created_by',
        render: (value: any, record: any) => {
          const user = users.find((user) => user.mainId == record.created_by);
          return user ? (
            <a href={`/app/team/collaborators/${user.recordId}/dashboard`} style={{ textDecoration: 'underline' }}>
              {user.displayName || `${user.firstname} ${user.lastname}`}
            </a>
          ) : null;
        },
      },
      {
        title: t('GLOBAL.STATUS'),
        dataIndex: 'shared',
        render: (value: boolean) => {
          return value ? (
            <span style={{ color: '#52c41a' }}>{t('USERS.CUSTOM_FILE_SHARED_STATUS')}</span>
          ) : (
            <span style={{ color: '#8c8c8c' }}>{t('USERS.CUSTOM_FILE_NOT_SHARED_STATUS')}</span>
          );
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'actions',
        render: (value: any, record: any) => {
          const isShared = record.shared;
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Button type="ghost">
                <a href={record.url} download target="_blank">
                  {t('GLOBAL.DOWNLOAD')}
                </a>
              </Button>
              {isShared ? (
                <Tooltip title={t('USERS.CUSTOM_FILE_STOP_SHARING_TOOLTIP')}>
                  <Button
                    danger
                    loading={isTogglingShare && record.id === loadingToggleShare}
                    onClick={() => onToggleShare(record.id)}
                  >
                    {t('USERS.CUSTOM_FILE_STOP_SHARING_BUTTON')}
                  </Button>
                </Tooltip>
              ) : (
                <Tooltip title={t('USERS.CUSTOM_FILE_SHARE_TOOLTIP')}>
                  <Button
                    type="primary"
                    style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                    loading={isTogglingShare && record.id === loadingToggleShare}
                    onClick={() => onToggleShare(record.id)}
                  >
                    {t('USERS.CUSTOM_FILE_SHARE_BUTTON')}
                  </Button>
                </Tooltip>
              )}
              <Popconfirm
                title={t('GLOBAL.ARE_YOU_SURE?')}
                okText={t('GLOBAL.YES')}
                cancelText={t('GLOBAL.NO')}
                onConfirm={() => onDelete(record.id)}
              >
                <Button type="primary" danger loading={record.id === loadingFileDelete}>
                  {t('GLOBAL.DELETE')}
                </Button>
              </Popconfirm>
            </div>
          );
        },
      },
    ]);
  }, [loadingFileDelete, users, t]);

  return { columns };
};
