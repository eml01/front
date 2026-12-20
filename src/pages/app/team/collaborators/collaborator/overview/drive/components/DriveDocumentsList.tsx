import Icon from '@/components/icon/Icon';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { deleteDocument, getDocuments, GetDocumentsParams } from '@/pages/app/documents/documents/api';
import { V4Document } from '@/pages/app/documents/documents/types/documents.types';
import FilesListItem from '@/pages/app/team/collaborators/collaborator/overview/documents/components/FilesListItem';
import { convertUtcToTimezoneDateAndTime, handleError } from '@/utils';
import { UploadOutlined } from '@ant-design/icons';
import { faEllipsisVertical, faFile } from '@fortawesome/free-solid-svg-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Dropdown, Menu, message, Pagination, Upload } from 'antd';
import { RcFile } from 'antd/es/upload/interface';
import axios from 'axios';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  userRecordId?: string;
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

const DriveDocumentsList: React.FC<Props> = ({ className, userRecordId }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment, activeDepartmentId },
  } = useContext(AppContext);
  const history = useHistory();
  const queryClient = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);
  const [loadingUpload, setLoadingUpload] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const initialParams = useMemo<GetDocumentsParams>(() => {
    const searchParams = new URLSearchParams(window.location.search);
    return {
      userRecordId,
      page: searchParams.get('page') ? parseInt(searchParams.get('page') as string, 10) : 1,
      per_page: 100,
      q: searchParams.get('q') || undefined,
      sort_by: searchParams.get('sort_by') || undefined,
      sort_direction: (searchParams.get('sort_direction') as 'asc' | 'desc') || undefined,
    } as GetDocumentsParams;
  }, [userRecordId]);

  const [params, setParams] = useState<GetDocumentsParams>(initialParams);

  const { data, isLoading: loading } = useQuery({
    queryKey: ['get-documents', activeDepartmentId, params],
    queryFn: () => getDocuments(params),
  });

  const { data: customFilesData, isLoading: loadingCustomFiles } = useQuery({
    queryKey: ['get-custom-files-documents', userRecordId],
    queryFn: async () => {
      if (!userRecordId) throw new Error('User record ID is required');
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files?departmentId=${activeDepartmentId}`,
      );
      return response.data || [];
    },
    enabled: !!userRecordId,
  });

  const documents = data?.data || [];
  const meta = data?.meta;

  // Filter custom files with type = document
  const documentFiles = useMemo(() => {
    if (!customFilesData) return [];
    return customFilesData.filter((file: any) => file.type === 'document');
  }, [customFilesData]);

  // Combine documents and custom files, sorted by date (most recent first)
  const allItems = useMemo(() => {
    const documentItems = documents.map((document) => ({
      id: `document-${document.id}`,
      type: 'document',
      document,
      isCustomFile: false,
      sortDate: new Date(document.createdAt).getTime(),
    }));
    const customFileItems = documentFiles.map((file: any) => ({
      id: `file-${file.id}`,
      type: 'file',
      file,
      isCustomFile: true,
      sortDate: new Date(file.created_at).getTime(),
    }));
    const combined = [...documentItems, ...customFileItems];
    // Sort by date descending (most recent first)
    return combined.sort((a, b) => b.sortDate - a.sortDate);
  }, [documents, documentFiles]);

  useEffect(() => {
    setParams(initialParams);
  }, [initialParams]);

  useEffect(() => {
    if (files.length === 0) return;
    uploadFiles();
    setFiles([]);
  }, [files]);

  const uploadFiles = () => {
    setLoadingUpload(true);
    const formData = new FormData();

    files.forEach((file) => {
      formData.append('files[]', file);
    });

    axios({
      url: `${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files`,
      method: 'POST',
      data: formData,
      params: {
        departmentId: activeDepartmentId,
        type: 'document',
      },
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      withCredentials: true,
    })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-documents', userRecordId] });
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

  const handlePaginationChange = (page: number, size?: number) => {
    setCurrentPage(page);
    if (size) {
      setPageSize(size);
    }
  };

  const handleDelete = (fileId: string) => {
    const item = allItems.find((i) => (i.isCustomFile ? i.file.id === fileId : i.id === `document-${fileId}`));
    if (!item) {
      // Try to find by document ID
      const documentItem = allItems.find((i) => !i.isCustomFile && i.document.id === fileId);
      if (documentItem) {
        deleteDocument(documentItem.document.id)
          .then(() => {
            message.success(t('DOCUMENTS.DOCUMENTS.DELETED_SUCCESSFULLY'));
          })
          .catch((err) => {
            handleError(err);
          });
      }
      return;
    }

    if (item.isCustomFile) {
      axios
        .delete(`${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files/${fileId}`)
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ['get-custom-files-documents', userRecordId] });
          message.success(t('USERS.CUSTOM_FILE_DELETED'));
        })
        .catch((err) => {
          handleError(err);
        });
    } else {
      deleteDocument(item.document.id)
        .then(() => {
          message.success(t('DOCUMENTS.DOCUMENTS.DELETED_SUCCESSFULLY'));
        })
        .catch((err) => {
          handleError(err);
        });
    }
  };

  const handleEdit = (document: V4Document) => {
    history.push(`/app/documents/documents/${document.id}`);
  };

  const handleDownload = (fileId: string) => {
    const item = allItems.find((i) => (i.isCustomFile ? i.file.id === fileId : i.id === `document-${fileId}`));

    if (item.isCustomFile) {
      if (item.file.url) {
        window.open(item.file.url, '_blank');
      }
    } else {
      const url = item.document.userDocuments.find(
        (userDocument: any) => userDocument.employee.recordId == userRecordId,
      )?.file;
      if (url) {
        window.open(url, '_blank');
      }
    }
  };

  const handleRename = (fileId: string, newFilename: string) => {
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files/${fileId}/rename`,
        { filename: newFilename },
        { params: { departmentId: activeDepartmentId } },
      )
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-documents', userRecordId] });
        message.success(t('GLOBAL.FILE_RENAMED_SUCCESSFULLY'));
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const handleSecure = (fileId: string) => {
    const item = allItems.find((i) => i.isCustomFile && i.file.id === fileId);
    if (!item || !item.isCustomFile) return;

    const wasSecured = item.file.secured === true || item.file.is_secure === true || item.file.secure === true;
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files/${fileId}/secure`)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-documents', userRecordId] });
        message.success(wasSecured ? t('GLOBAL.UNSECURED_SUCCESSFULLY') : t('GLOBAL.SECURED_SUCCESSFULLY'));
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const handleShare = (fileId: string) => {
    const item = allItems.find((i) => i.isCustomFile && i.file.id === fileId);
    if (!item || !item.isCustomFile) return;

    const wasShared = item.file.shared === true || item.file.shared === 1;
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files/${fileId}/share`)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-documents', userRecordId] });
        message.success(wasShared ? t('GLOBAL.UNSHARED_SUCCESSFULLY') : t('GLOBAL.SHARED_SUCCESSFULLY'));
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const paginatedItems = allItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const beforeUpload = (file: RcFile, files: RcFile[]) => {
    handleUpload(files);
    return false;
  };

  return (
    <TableView className={className}>
      <header>
        <div className="right">
          <Upload
            multiple
            beforeUpload={beforeUpload}
            showUploadList={false}
            maxCount={5}
            accept={safeMimeTypes.join(',')}
          >
            <Button type="primary" loading={loadingUpload}>
              <UploadOutlined />
              <span>{t('GLOBAL.UPLOAD')}</span>
            </Button>
          </Upload>
        </div>
      </header>
      <div className="documents-list">
        {loading || loadingCustomFiles ? (
          <div className="loading">Loading...</div>
        ) : allItems.length === 0 ? (
          <div className="empty">
            <div className="documents-empty-message">
              {t('GLOBAL.DOCUMENTS_FOLDER_EMPTY_MESSAGE')
                .split('\n')
                .map((line, index) => (
                  <p key={index}>{line}</p>
                ))}
            </div>
          </div>
        ) : (
          paginatedItems.map((item) => {
            if (item.isCustomFile) {
              return (
                <FilesListItem
                  key={item.id}
                  file={item.file}
                  onDelete={handleDelete}
                  onDownload={handleDownload}
                  onRename={handleRename}
                  onSecure={handleSecure}
                  onShare={handleShare}
                />
              );
            } else {
              const document = item.document;
              const menu = (
                <Menu>
                  <Menu.Item key="download" onClick={() => handleDownload(document.id)}>
                    {t('GLOBAL.DOWNLOAD')}
                  </Menu.Item>
                  <Menu.Item key="edit" onClick={() => handleEdit(document)}>
                    {t('GLOBAL.EDIT')}
                  </Menu.Item>
                </Menu>
              );

              return (
                <div key={item.id} className="document-item">
                  <div className="document-info">
                    <div className="document-icon">
                      <Icon icon={faFile} />
                    </div>
                    <div className="document-details">
                      <div className="document-name">{document.title}</div>
                      <div className="document-meta">
                        {document.creator?.fullName && (
                          <>
                            <span>
                              {t('GLOBAL.CREATED_BY')}: {document.creator.fullName}
                            </span>
                            <span className="separator">•</span>
                          </>
                        )}
                        <span>#{document.id}</span>
                        {document.sentAt && (
                          <>
                            <span className="separator">•</span>
                            <span>
                              {t('general.sent-on')}:{' '}
                              {convertUtcToTimezoneDateAndTime(document.sentAt, activeDepartment)}
                            </span>
                          </>
                        )}
                        {document.expiryDate && (
                          <>
                            <span className="separator">•</span>
                            <span>
                              {t('GLOBAL.EXPIRATION_DATE')}:{' '}
                              {convertUtcToTimezoneDateAndTime(document.expiryDate, activeDepartment, 'L')}
                            </span>
                          </>
                        )}
                        {document.signatureRequired && (
                          <>
                            <span className="separator">•</span>
                            <span className="signature-required">{t('documents.documents.signature-required')}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="document-actions">
                    <Dropdown overlay={menu} trigger={['click']} placement="bottomRight">
                      <button className="more-button" type="button">
                        <Icon icon={faEllipsisVertical} />
                      </button>
                    </Dropdown>
                  </div>
                </div>
              );
            }
          })
        )}
      </div>
      {allItems.length > 0 && Math.ceil(allItems.length / pageSize) >= 2 && (
        <div className="pagination-container">
          <Pagination
            current={currentPage}
            pageSize={pageSize}
            total={allItems.length}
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

const DriveDocumentsListStyled = styled(DriveDocumentsList)`
  header {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    margin-bottom: 16px;

    .right {
      display: flex;
      align-items: center;
      gap: 10px;
    }
  }

  .documents-list {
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
    .documents-empty-message {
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

  .document-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px;
    border-bottom: 1px solid #e8e8e8;
    transition: background-color 0.2s;

    &:hover {
      background-color: #fafafa;
    }

    .document-info {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;

      .document-icon {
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

      .document-details {
        flex: 1;
        min-width: 0;

        .document-name {
          font-size: 14px;
          font-weight: 500;
          color: #202124;
          margin-bottom: 4px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .document-meta {
          font-size: 12px;
          color: #666;
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;

          .separator {
            color: #ccc;
          }

          .signature-required {
            color: #1890ff;
          }
        }
      }
    }

    .document-actions {
      display: flex;
      align-items: center;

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

  .pagination-container {
    padding: 16px;
    display: flex;
    justify-content: flex-end;
    border-top: 1px solid #e8e8e8;
  }
`;

export default DriveDocumentsListStyled;
