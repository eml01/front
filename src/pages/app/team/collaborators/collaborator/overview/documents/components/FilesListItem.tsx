import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import { faDownload, faEdit, faEllipsisVertical, faLock, faShareAlt, faTrash } from '@fortawesome/free-solid-svg-icons';
import { Dropdown, Input, Menu, Modal, Popconfirm, Tooltip } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { FileIcon } from './fileIconUtils';
import { getFileType } from './utils';

interface Props {
  className?: string;
  file: any;
  onDelete: (fileId: string) => void;
  onSecure?: (fileId: string) => void;
  onShare?: (fileId: string) => void;
  onDownload?: (fileId: string) => void;
  onRename?: (fileId: string, newFilename: string) => void;
  loadingDelete?: string;
  isAutresFolder?: boolean;
}

const FilesListItem: React.FC<Props> = ({
  className,
  file,
  onDelete,
  onSecure,
  onShare,
  onDownload,
  onRename,
  loadingDelete,
  isAutresFolder,
}) => {
  const { t } = useTranslation();
  const { users } = useAppState();
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [newFilename, setNewFilename] = useState('');

  const uploadedBy = users.find((user) => user.mainId == file.created_by);
  const isSecured = file.secured === true || file.is_secure === true || file.secure === true;
  const isShared = file.shared === true || file.shared === 1;
  const isPayslip = file.type === 'payslip';

  const handleDownload = () => {
    if (onDownload) {
      onDownload(file.id);
    } else {
      window.open(file.url, '_blank');
    }
  };

  const handleRenameClick = () => {
    setNewFilename(file.fileName || file.filename || '');
    setRenameModalVisible(true);
  };

  const handleRenameConfirm = () => {
    if (newFilename.trim() && onRename) {
      onRename(file.id, newFilename.trim());
      setRenameModalVisible(false);
      setNewFilename('');
    }
  };

  const handleRenameCancel = () => {
    setRenameModalVisible(false);
    setNewFilename('');
  };

  const menu = (
    <Menu>
      <Menu.Item key="download" icon={<Icon icon={faDownload} />} onClick={handleDownload}>
        {t('GLOBAL.DOWNLOAD')}
      </Menu.Item>
      {onRename && (
        <Menu.Item key="rename" icon={<Icon icon={faEdit} />} onClick={handleRenameClick}>
          {t('GLOBAL.RENAME')}
        </Menu.Item>
      )}
      {onSecure && !isPayslip && (
        <Menu.Item key="secure" icon={<Icon icon={faLock} />} onClick={() => onSecure(file.id)}>
          {isSecured ? t('GLOBAL.UNSECURE') : t('GLOBAL.SECURE')}
        </Menu.Item>
      )}
      {onShare && !isPayslip && (
        <Menu.Item key="share" icon={<Icon icon={faShareAlt} />} onClick={() => onShare(file.id)}>
          {isShared ? t('GLOBAL.UNSHARE') : t('GLOBAL.SHARE')}
        </Menu.Item>
      )}
      <Menu.Item
        key="delete"
        danger
        icon={<Icon icon={faTrash} />}
        onClick={() => {
          // Delete will be handled by Popconfirm
        }}
      >
        <Popconfirm
          title={t('GLOBAL.ARE_YOU_SURE?')}
          okText={t('GLOBAL.YES')}
          cancelText={t('GLOBAL.NO')}
          onConfirm={() => onDelete(file.id)}
        >
          <span>{t('GLOBAL.DELETE')}</span>
        </Popconfirm>
      </Menu.Item>
    </Menu>
  );

  return (
    <div className={className}>
      <div className="file-info">
        <div className="file-icon">
          <FileIcon filename={file.fileName || file.filename} />
        </div>
        <div className="file-details">
          <div className="file-name">{file.fileName || file.filename}</div>
          <div className="file-meta">
            <span className="file-type">{getFileType(file.fileName || file.filename)}</span>
            {uploadedBy && (
              <>
                <span className="separator">•</span>
                <span className="uploaded-by">
                  {t('GLOBAL.UPLOADED_BY')}:{' '}
                  {uploadedBy.displayName || `${uploadedBy.firstname} ${uploadedBy.lastname}`}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="file-actions">
        <div className="status-indicators">
          {isSecured && onSecure && !isPayslip && (
            <Tooltip title={t('GLOBAL.SECURED')}>
              <div className="secure-indicator">
                <Icon icon={faLock} className="secure-icon-active" />
              </div>
            </Tooltip>
          )}
          {isShared && onShare && !isPayslip && (
            <Tooltip title={t('GLOBAL.SHARED')}>
              <div className="share-indicator">
                <Icon icon={faShareAlt} className="share-icon-active" />
              </div>
            </Tooltip>
          )}
        </div>
        <Dropdown overlay={menu} trigger={['click']} placement="bottomRight">
          <button className="more-button" type="button">
            <Icon icon={faEllipsisVertical} />
          </button>
        </Dropdown>
      </div>
      <Modal
        title={t('GLOBAL.RENAME_FILE')}
        visible={renameModalVisible}
        onOk={handleRenameConfirm}
        onCancel={handleRenameCancel}
        okText={t('GLOBAL.SAVE')}
        cancelText={t('GLOBAL.CANCEL')}
      >
        <Input
          value={newFilename}
          onChange={(e) => setNewFilename(e.target.value)}
          placeholder={t('GLOBAL.FILE_NAME')}
          onPressEnter={handleRenameConfirm}
          autoFocus
        />
      </Modal>
    </div>
  );
};

const FilesListItemStyled = styled(FilesListItem)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid #e8e8e8;
  transition: background-color 0.2s;

  &:hover {
    background-color: #fafafa;
  }

  .file-info {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;

    .file-icon {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 16px;
      background-color: #f5f5f5;
      border-radius: 4px;
      font-size: 20px;
      color: #666;
      position: relative;

      .secure-badge {
        position: absolute;
        top: -4px;
        right: -4px;
        background: #fff;
        border-radius: 50%;
        padding: 2px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        color: #ea4335;
        font-size: 10px;
      }
    }

    .file-details {
      flex: 1;
      min-width: 0;

      .file-name {
        font-size: 14px;
        font-weight: 500;
        color: #202124;
        margin-bottom: 4px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        display: flex;
        align-items: center;
        gap: 6px;

        .secure-icon-inline {
          color: #ea4335;
          font-size: 12px;
        }

        .secure-icon-inline-light {
          color: #b0b0b0;
          font-size: 12px;
        }

        .share-icon-inline {
          color: #4285f4;
          font-size: 12px;
        }
      }

      .file-meta {
        font-size: 12px;
        color: #666;
        display: flex;
        align-items: center;
        gap: 8px;

        .separator {
          color: #ccc;
        }
      }
    }
  }

  .file-actions {
    display: flex;
    align-items: center;
    gap: 8px;

    .status-indicators {
      display: flex;
      align-items: center;
      gap: 8px;

      .secure-indicator {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 4px;
        color: #ea4335;
        font-size: 16px;
      }

      .share-indicator {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 4px;
        color: #4285f4;
        font-size: 16px;
      }
    }

    .more-button {
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #666;
      font-size: 16px;
      border-radius: 4px;
      transition: background-color 0.2s;

      &:hover {
        background-color: #f0f0f0;
      }
    }
  }
`;

export default FilesListItemStyled;
