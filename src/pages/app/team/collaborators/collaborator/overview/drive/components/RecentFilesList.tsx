import Icon from '@/components/icon/Icon';
import AuthContext from '@/context';
import { useAppState } from '@/hooks/use-app-state';
import { getContracts, GetContractsParams } from '@/pages/app/documents/contracts/api';
import { getDocuments, GetDocumentsParams } from '@/pages/app/documents/documents/api';
import { IUser } from '@/types/user.model';
import { handleError } from '@/utils';
import {
  faDownload,
  faEdit,
  faEllipsisVertical,
  faFile,
  faFileAlt,
  faFileLines,
  faLock,
  faShareAlt,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Dropdown, Input, Menu, message, Modal, Popconfirm, Tooltip } from 'antd';
import axios from 'axios';
import React, { useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  user?: IUser;
}

type RecentFile = {
  id: string;
  type: 'custom' | 'contract' | 'document' | 'payslip';
  name: string;
  createdAt: string;
  url?: string;
  contractId?: string;
  documentId?: string;
  fileId?: string;
  payslipId?: string;
  secured?: boolean;
  shared?: boolean;
};

const RecentFilesList: React.FC<Props> = ({ className, user }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const queryClient = useQueryClient();
  const { activeDepartmentId } = useAppState();
  const {
    state: { userDetails },
  } = useContext(AuthContext);
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [renamingFile, setRenamingFile] = useState<RecentFile | null>(null);
  const [newFilename, setNewFilename] = useState('');

  // Fetch custom files
  const { data: customFilesData } = useQuery({
    queryKey: ['recent-custom-files', user?.recordId],
    queryFn: async () => {
      const { data } = await axios.get(
        `${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files?departmentId=${activeDepartmentId}`,
      );
      return data || [];
    },
    enabled: !!user?.recordId,
  });

  // Fetch contracts
  const contractsParams: GetContractsParams = useMemo(
    () => ({
      userRecordId: user?.recordId || undefined,
      page: 1,
      per_page: 100,
      sort_by: 'date_created',
      sort_direction: 'desc',
    }),
    [user?.recordId],
  );

  const { data: contractsData } = useQuery({
    queryKey: ['recent-contracts', contractsParams],
    queryFn: () => getContracts(contractsParams),
    enabled: !!user?.recordId,
  });

  // Fetch documents
  const documentsParams: GetDocumentsParams = useMemo(
    () => ({
      userRecordId: user?.recordId || undefined,
      page: 1,
      per_page: 100,
      sort_by: 'created_at',
      sort_direction: 'desc',
    }),
    [user?.recordId],
  );

  const { data: documentsData } = useQuery({
    queryKey: ['recent-documents', documentsParams],
    queryFn: () => getDocuments(documentsParams),
    enabled: !!user?.recordId,
  });

  // Payslips are already included in customFilesData, filter them
  const payslipsData = useMemo(() => {
    if (!customFilesData) return { data: [] };
    const payslips = customFilesData.filter((file: any) => file.type === 'payslip');
    return { data: payslips };
  }, [customFilesData]);

  // Combine and sort all files
  const recentFiles = useMemo<RecentFile[]>(() => {
    const files: RecentFile[] = [];

    // Add custom files (excluding payslips, they are added separately)
    if (customFilesData) {
      customFilesData.forEach((file: any) => {
        if (!file.deleted_at && file.type == null) {
          files.push({
            id: `custom-${file.id}`,
            type: 'custom',
            name: file.filename,
            createdAt: file.created_at,
            url: file.url,
            fileId: file.id,
            secured: file.secured === true || file.is_secure === true || file.secure === true,
            shared: file.shared === true || file.shared === 1,
          });
        }
      });
    }

    // Add contracts
    if (contractsData?.data) {
      contractsData.data.forEach((contract: any) => {
        files.push({
          id: `contract-${contract.id}`,
          type: 'contract',
          name: `${t('GLOBAL.CONTRACT')} #${contract.id}`,
          createdAt: contract.createdAt || contract.date_created || contract.created_at,
          contractId: contract.id,
        });
      });
    }

    // Add documents
    if (documentsData?.data) {
      documentsData.data.forEach((document: any) => {
        files.push({
          id: `document-${document.id}`,
          type: 'document',
          name: document.title || document.name || `Document #${document.id}`,
          createdAt: document.createdAt || document.created_at || document.date_created,
          documentId: document.id,
        });
      });
    }

    // Add payslips from custom-files (only if user has access)
    if (payslipsData?.data && userDetails?.params?.params?.payslips_access) {
      payslipsData.data.forEach((payslip: any) => {
        files.push({
          id: `payslip-${payslip.id}`,
          type: 'payslip',
          name: payslip.filename,
          createdAt: payslip.created_at,
          payslipId: String(payslip.id),
          url: payslip.url,
        });
      });
    }

    // Sort by creation date (most recent first) and take top 10
    return files
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return dateB - dateA;
      })
      .slice(0, 10);
  }, [customFilesData, contractsData, documentsData, payslipsData, t, userDetails?.params?.params?.payslips_access]);

  const handleFileClick = (file: RecentFile) => {
    if (file.type === 'custom' && file.url) {
      window.open(file.url, '_blank');
    } else if (file.type === 'contract' && file.contractId) {
      history.push(`/app/documents/contracts/${file.contractId}`);
    } else if (file.type === 'document' && file.documentId) {
      history.push(`/app/documents/documents/${file.documentId}`);
    } else if (file.type === 'payslip') {
      if (file.url) {
        window.open(file.url, '_blank');
      } else if (file.payslipId) {
        // Navigate to payslips page or open the payslip
        history.push(`/app/team/collaborators/${user?.recordId}/drive/payslips`);
      }
    }
  };

  const handleDownload = (file: RecentFile) => {
    if (file.type === 'custom' && file.url) {
      window.open(file.url, '_blank');
    } else if (file.type === 'contract' && file.contractId) {
      // Contract download would need to fetch the PDF URL first
      history.push(`/app/documents/contracts/${file.contractId}`);
    } else if (file.type === 'document' && file.documentId) {
      history.push(`/app/documents/documents/${file.documentId}`);
    } else if (file.type === 'payslip' && file.url) {
      window.open(file.url, '_blank');
    }
  };

  const handleSecure = (file: RecentFile) => {
    if (file.type !== 'custom' || !file.fileId) return;

    const wasSecured = file.secured === true;
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files/${file.fileId}/secure`)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['recent-custom-files', user?.recordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-count-drive', user?.recordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-folder-view', user?.recordId] });
        message.success(wasSecured ? t('GLOBAL.UNSECURED_SUCCESSFULLY') : t('GLOBAL.SECURED_SUCCESSFULLY'));
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const handleShare = (file: RecentFile) => {
    if (file.type !== 'custom' || !file.fileId) return;

    const wasShared = file.shared === true;
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files/${file.fileId}/share`)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['recent-custom-files', user?.recordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-count-drive', user?.recordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-folder-view', user?.recordId] });
        message.success(wasShared ? t('GLOBAL.UNSHARED_SUCCESSFULLY') : t('GLOBAL.SHARED_SUCCESSFULLY'));
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const handleDelete = (file: RecentFile) => {
    if (file.type !== 'custom' || !file.fileId) return;

    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files/${file.fileId}`)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['recent-custom-files', user?.recordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-count-drive', user?.recordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-folder-view', user?.recordId] });
        message.success(t('USERS.CUSTOM_FILE_DELETED'));
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const handleRename = (file: RecentFile) => {
    if (file.type !== 'custom' || !file.fileId) return;
    setRenamingFile(file);
    setNewFilename(file.name);
    setRenameModalVisible(true);
  };

  const handleRenameConfirm = () => {
    if (!renamingFile || !renamingFile.fileId || !newFilename.trim()) return;

    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files/${renamingFile.fileId}/rename`,
        { filename: newFilename.trim() },
        { params: { departmentId: activeDepartmentId } },
      )
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['recent-custom-files', user?.recordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-count-drive', user?.recordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-folder-view', user?.recordId] });
        message.success(t('GLOBAL.FILE_RENAMED_SUCCESSFULLY'));
        setRenameModalVisible(false);
        setRenamingFile(null);
        setNewFilename('');
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const handleRenameCancel = () => {
    setRenameModalVisible(false);
    setRenamingFile(null);
    setNewFilename('');
  };

  const getFileIcon = (type: RecentFile['type']) => {
    switch (type) {
      case 'custom':
        return faFileAlt;
      case 'contract':
        return faFileLines;
      case 'document':
        return faFile;
      case 'payslip':
        return faFileLines;
      default:
        return faFile;
    }
  };

  const getFileTypeLabel = (type: RecentFile['type']) => {
    switch (type) {
      case 'custom':
        return t('GLOBAL.FILE');
      case 'contract':
        return t('GLOBAL.CONTRACT');
      case 'document':
        return t('GLOBAL.DOCUMENT');
      case 'payslip':
        return t('PAYSLIPS.TITLE');
      default:
        return '';
    }
  };

  if (recentFiles.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      <h3 className="recent-files-title">{t('GLOBAL.RECENT_FILES')}</h3>
      <div className="recent-files-list">
        {recentFiles.map((file) => {
          const isCustomFile = file.type === 'custom';
          const isSecured = file.secured === true;
          const isShared = file.shared === true;

          const menu = (
            <Menu>
              <Menu.Item key="download" icon={<Icon icon={faDownload} />} onClick={() => handleDownload(file)}>
                {t('GLOBAL.DOWNLOAD')}
              </Menu.Item>
              {isCustomFile && (
                <Menu.Item key="rename" icon={<Icon icon={faEdit} />} onClick={() => handleRename(file)}>
                  {t('GLOBAL.RENAME')}
                </Menu.Item>
              )}
              {isCustomFile && !isSecured && (
                <Menu.Item key="secure" icon={<Icon icon={faLock} />} onClick={() => handleSecure(file)}>
                  {t('GLOBAL.SECURE')}
                </Menu.Item>
              )}
              {isCustomFile && !isShared && (
                <Menu.Item key="share" icon={<Icon icon={faShareAlt} />} onClick={() => handleShare(file)}>
                  {t('GLOBAL.SHARE')}
                </Menu.Item>
              )}
              {isCustomFile && (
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
                    onConfirm={() => handleDelete(file)}
                  >
                    <span>{t('GLOBAL.DELETE')}</span>
                  </Popconfirm>
                </Menu.Item>
              )}
            </Menu>
          );

          return (
            <div key={file.id} className="recent-file-item" onClick={() => handleFileClick(file)}>
              <div className="file-icon">
                <Icon icon={getFileIcon(file.type)} />
              </div>
              <div className="file-details">
                <div className="file-name">{file.name}</div>
                <div className="file-meta">
                  <span className="file-type">{getFileTypeLabel(file.type)}</span>
                  <span className="separator">•</span>
                  <span className="file-date">
                    {new Date(file.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              </div>
              <div className="file-actions" onClick={(e) => e.stopPropagation()}>
                <div className="status-indicators">
                  {isSecured && isCustomFile && (
                    <Tooltip title={t('GLOBAL.SECURED')}>
                      <div className="secure-indicator">
                        <Icon icon={faLock} className="secure-icon-active" />
                      </div>
                    </Tooltip>
                  )}
                  {isShared && isCustomFile && (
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
            </div>
          );
        })}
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

const RecentFilesListStyled = styled(RecentFilesList)`
  margin-top: 40px;
  padding-top: 24px;
  border-top: 1px solid #e0e0e0;

  .recent-files-title {
    font-size: 18px;
    font-weight: 600;
    color: #202124;
    margin-bottom: 16px;
  }

  .recent-files-list {
    background: #fff;
    border-radius: 4px;
    border: 1px solid #e0e0e0;
    overflow: hidden;
  }

  .recent-file-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px;
    border-bottom: 1px solid #e8e8e8;
    cursor: pointer;
    transition: background-color 0.2s;

    &:hover {
      background-color: #fafafa;
    }

    &:last-child {
      border-bottom: none;
    }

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
  }
`;

export default RecentFilesListStyled;
