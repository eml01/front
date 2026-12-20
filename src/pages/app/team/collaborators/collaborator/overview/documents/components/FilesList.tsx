import { useAppState } from '@/hooks/use-app-state';
import TableView from '@/layouts/TableView';
import { IUser } from '@/types/user.model';
import { handleError } from '@/utils';
import { message, Pagination } from 'antd';
import { RcFile } from 'antd/es/upload/interface';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import FilesListHeader from './FilesListHeader';
import FilesListItem from './FilesListItem';

interface Props {
  className?: string;
  user?: IUser;
  filterSecured?: boolean;
  isAutresFolder?: boolean;
  folderId?: string;
}

const safeMimeTypes = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/bmp',
  'image/x-eps',
  'image/vnd.adobe.photoshop',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'application/zip',
];

interface UserFile {
  id: string;
  fileName?: string;
  filename?: string;
  url: string;
  secured?: boolean | number;
  shared?: boolean | number;
  type?: string;
  drive_folder_id?: string;
  [key: string]: any;
}

const FilesList: React.FC<Props> = ({ className, user, filterSecured, isAutresFolder, folderId }) => {
  const { t } = useTranslation();
  const { activeDepartmentId } = useAppState();
  const [files, setFiles] = useState<File[]>([]);
  const [userFiles, setUserFiles] = useState<UserFile[]>([]);
  const [loadingUserFiles, setLoadingUserFiles] = useState<boolean>(false);
  const [loadingUpload, setLoadingUpload] = useState<boolean>(false);
  const [loadingFileDelete, setLoadingFileDelete] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  useEffect(() => {
    getUserFiles();
  }, [user, filterSecured, isAutresFolder]);

  useEffect(() => {
    if (files.length === 0) return;
    uploadFiles();
    setFiles([]);
  }, [files]);

  const onDelete = (fileId: string) => {
    setLoadingFileDelete(fileId);
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files/${fileId}`)
      .then(({ data }: { data: any }) => {
        getUserFiles();
        message.success(t('USERS.CUSTOM_FILE_DELETED'));
      })
      .catch((err: any) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingUserFiles(false);
        setLoadingFileDelete('');
      });
  };

  const getUserFiles = () => {
    setLoadingUserFiles(true);
    axios
      .get(
        `${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files?departmentId=${activeDepartmentId}`,
      )
      .then(({ data }: { data: UserFile[] }) => {
        let filteredData = data;
        if (filterSecured === true) {
          // Only secured files, including payslips
          filteredData = data.filter((file: UserFile) => {
            const isSecured = file.secured === true || file.is_secure === true || file.secure === true;
            return isSecured;
          });
        } else if (filterSecured === false) {
          // Only non-secured files (old behavior)
          filteredData = data.filter((file: UserFile) => {
            const isSecured = file.secured === true || file.is_secure === true || file.secure === true;
            return !isSecured;
          });
        }
        // If filterSecured is undefined, show all files (new behavior for "Autres")
        // But exclude payslips from "Autres" folder
        if (isAutresFolder) {
          filteredData = filteredData.filter((file: UserFile) => file.type == null && file.drive_folder_id === null);
        }

        if (folderId) {
          filteredData = filteredData.filter((file: UserFile) => file.drive_folder_id == folderId);
        }

        // Sort by created_at descending (most recent first)
        filteredData.sort((a: UserFile, b: UserFile) => {
          const dateA = new Date(a.created_at || a.createdAt || 0).getTime();
          const dateB = new Date(b.created_at || b.createdAt || 0).getTime();
          return dateB - dateA;
        });
        setUserFiles(filteredData);
      })
      .catch((err: any) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingUserFiles(false);
      });
  };

  const uploadFiles = () => {
    setLoadingUpload(true);
    const formData = new FormData();

    files.forEach((file) => {
      formData.append('files[]', file);
    });

    axios({
      url: `${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files`,
      method: 'POST',
      data: formData,
      params: {
        departmentId: activeDepartmentId,
        folderId,
      },
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      withCredentials: true,
    })
      .then(({ data }: { data: any }) => {
        getUserFiles();
        message.success(t('USERS.CUSTOM_FILES_UPLOADED'));
      })
      .catch((err: any) => {
        handleError(err);
      })
      .finally(() => {
        setFiles([]);
        setLoadingUpload(false);
      });
  };

  const handleUpload = (files: RcFile[]) => {
    setFiles(files);
  };

  const handleSecure = (fileId: string) => {
    const file = userFiles.find((f: UserFile) => f.id === fileId);
    const wasSecured = file?.secured === true || file?.secured === 1;
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files/${fileId}/secure`)
      .then(({ data }: { data: any }) => {
        getUserFiles();
        message.success(wasSecured ? t('GLOBAL.UNSECURED_SUCCESSFULLY') : t('GLOBAL.SECURED_SUCCESSFULLY'));
      })
      .catch((err: any) => {
        handleError(err);
      });
  };

  const handleDownload = (fileId: string) => {
    const file = userFiles.find((f: UserFile) => f.id === fileId);
    if (file?.url) {
      window.open(file.url, '_blank');
    }
  };

  const handleShare = (fileId: string) => {
    const file = userFiles.find((f: UserFile) => f.id === fileId);
    const wasShared = file?.shared === true || file?.shared === 1;
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files/${fileId}/share`)
      .then(({ data }: { data: any }) => {
        getUserFiles();
        message.success(wasShared ? t('GLOBAL.UNSHARED_SUCCESSFULLY') : t('GLOBAL.SHARED_SUCCESSFULLY'));
      })
      .catch((err: any) => {
        handleError(err);
      });
  };

  const handleRename = (fileId: string, newFilename: string) => {
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/custom-files/${fileId}/rename`,
        { filename: newFilename },
        { params: { departmentId: activeDepartmentId } },
      )
      .then(({ data }: { data: any }) => {
        getUserFiles();
        message.success(t('GLOBAL.FILE_RENAMED_SUCCESSFULLY'));
      })
      .catch((err: any) => {
        handleError(err);
      });
  };

  const handlePaginationChange = (page: number, size?: number) => {
    setCurrentPage(page);
    if (size) {
      setPageSize(size);
    }
  };

  const paginatedFiles = userFiles.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <TableView className={className}>
      <FilesListHeader
        onUpload={handleUpload}
        loading={loadingUpload}
        accept={safeMimeTypes.join(',')}
        showUpload={filterSecured !== true}
      />
      <div className="files-list">
        {loadingUserFiles ? (
          <div className="loading">Loading...</div>
        ) : userFiles.length === 0 ? (
          <div className="empty">
            {filterSecured === true ? (
              <div className="secured-empty-message">
                {t('GLOBAL.SECURED_FOLDER_EMPTY_MESSAGE')
                  .split('\n')
                  .map((line, index) => (
                    <p key={index}>{line}</p>
                  ))}
              </div>
            ) : filterSecured === false ? (
              <div className="others-empty-message">
                {t('GLOBAL.OTHERS_FOLDER_EMPTY_MESSAGE')
                  .split('\n')
                  .map((line, index) => (
                    <p key={index}>{line}</p>
                  ))}
              </div>
            ) : (
              <div className="custom-empty-message">
                {t('GLOBAL.CUSTOM_FOLDER_EMPTY_MESSAGE')
                  .split('\n')
                  .map((line, index) => (
                    <p key={index}>{line}</p>
                  ))}
              </div>
            )}
          </div>
        ) : (
          paginatedFiles.map((file: UserFile) => (
            <FilesListItem
              key={file.id}
              file={file}
              onDelete={onDelete}
              onSecure={handleSecure}
              onShare={handleShare}
              onDownload={handleDownload}
              onRename={handleRename}
              loadingDelete={loadingFileDelete}
              isAutresFolder={isAutresFolder}
            />
          ))
        )}
      </div>
      {userFiles.length > 0 && Math.ceil(userFiles.length / pageSize) >= 2 && (
        <div className="pagination-container">
          <Pagination
            current={currentPage}
            pageSize={pageSize}
            total={userFiles.length}
            showSizeChanger
            showTotal={(total, range) => `${range[0]}-${range[1]} ${t('GLOBAL.OF')} ${total}`}
            onChange={handlePaginationChange}
            onShowSizeChange={handlePaginationChange}
          />
        </div>
      )}
    </TableView>
  );
};

export default styled(FilesList)`
  .files-list {
    background: #fff;
    border-radius: 4px;
    overflow: hidden;
  }

  .loading,
  .empty {
    padding: 40px;
    text-align: center;
    color: #999;
  }

  .empty {
    .secured-empty-message,
    .others-empty-message,
    .custom-empty-message {
      max-width: 600px;
      text-align: center;
      font-size: 14px;
      color: darkgrey;
      line-height: 19.5px;
      margin: 0 auto;

      p {
        margin: 0 0 12px 0;

        &:last-child {
          margin-bottom: 0;
        }
      }
    }
  }

  .pagination-container {
    padding: 16px;
    display: flex;
    justify-content: flex-end;
    border-top: 1px solid #e8e8e8;
  }
`;
