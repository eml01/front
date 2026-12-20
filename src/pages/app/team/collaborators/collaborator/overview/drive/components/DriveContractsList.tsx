import Icon from '@/components/icon/Icon';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { deleteContract, getContracts, GetContractsParams } from '@/pages/app/documents/contracts/api';
import { V4Contract } from '@/pages/app/documents/contracts/types/contracts.types';
import FilesListItem from '@/pages/app/team/collaborators/collaborator/overview/documents/components/FilesListItem';
import { convertUtcToTimezoneDateAndTime, handleError } from '@/utils';
import { UploadOutlined } from '@ant-design/icons';
import { faArrowsRotate, faEllipsisVertical, faFileLines } from '@fortawesome/free-solid-svg-icons';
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

const DriveContractsList: React.FC<Props> = ({ className, userRecordId }) => {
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

  const initialParams = useMemo<GetContractsParams>(() => {
    const searchParams = new URLSearchParams(window.location.search);
    return {
      userRecordId,
      page: searchParams.get('page') ? parseInt(searchParams.get('page') as string, 10) : 1,
      per_page: 100,
      q: searchParams.get('q') || undefined,
      active: searchParams.get('active') ? searchParams.get('active') === '1' : undefined,
      signed: searchParams.get('signed') ? searchParams.get('signed') === '1' : undefined,
      sort_by: searchParams.get('sort_by') || undefined,
      sort_direction: (searchParams.get('sort_direction') as 'asc' | 'desc') || undefined,
    } as GetContractsParams;
  }, [userRecordId]);

  const [params, setParams] = useState<GetContractsParams>(initialParams);

  const { data, isLoading: loading } = useQuery({
    queryKey: ['get-contracts', activeDepartmentId, params],
    queryFn: () => getContracts(params),
  });

  const { data: customFilesData, isLoading: loadingCustomFiles } = useQuery({
    queryKey: ['get-custom-files-contracts', userRecordId],
    queryFn: async () => {
      if (!userRecordId) throw new Error('User record ID is required');
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files?departmentId=${activeDepartmentId}`,
      );
      return response.data || [];
    },
    enabled: !!userRecordId,
  });

  const contracts = data?.data || [];
  const meta = data?.meta;

  // Filter custom files with type = contract
  const contractFiles = useMemo(() => {
    if (!customFilesData) return [];
    return customFilesData.filter((file: any) => file.type === 'contract');
  }, [customFilesData]);

  // Combine contracts and custom files, sorted by date (most recent first)
  const allItems = useMemo(() => {
    const contractItems = contracts.map((contract) => ({
      id: `contract-${contract.id}`,
      type: 'contract',
      contract,
      isCustomFile: false,
      sortDate: new Date(contract.createdAt).getTime(),
    }));
    const customFileItems = contractFiles.map((file: any) => ({
      id: `file-${file.id}`,
      type: 'file',
      file,
      isCustomFile: true,
      sortDate: new Date(file.created_at).getTime(),
    }));
    const combined = [...contractItems, ...customFileItems];
    // Sort by date descending (most recent first)
    return combined.sort((a, b) => b.sortDate - a.sortDate);
  }, [contracts, contractFiles]);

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
        type: 'contract',
      },
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      withCredentials: true,
    })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-contracts', userRecordId] });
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
    const item = allItems.find((i) => (i.isCustomFile ? i.file.id === fileId : i.id === `contract-${fileId}`));
    if (!item) {
      // Try to find by contract ID
      const contractItem = allItems.find((i) => !i.isCustomFile && i.contract.id === fileId);
      if (contractItem) {
        deleteContract(contractItem.contract.id)
          .then(() => {
            message.success(t('DOCUMENTS.CONTRACTS.DELETED_SUCCESSFULLY'));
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
          queryClient.invalidateQueries({ queryKey: ['get-custom-files-contracts', userRecordId] });
          message.success(t('USERS.CUSTOM_FILE_DELETED'));
        })
        .catch((err) => {
          handleError(err);
        });
    } else {
      deleteContract(item.contract.id)
        .then(() => {
          message.success(t('DOCUMENTS.CONTRACTS.DELETED_SUCCESSFULLY'));
        })
        .catch((err) => {
          handleError(err);
        });
    }
  };

  const handleDownload = (fileId: string) => {
    const item = allItems.find((i) => (i.isCustomFile ? i.file.id === fileId : i.id === `contract-${fileId}`));
    if (!item) {
      // Try to find by contract ID
      const contractItem = allItems.find((i) => !i.isCustomFile && i.contract.id === fileId);
      if (contractItem) {
        window.open(contractItem.contract.pdfUrl, '_blank');
      }
      return;
    }

    if (item.isCustomFile) {
      if (item.file.url) {
        window.open(item.file.url, '_blank');
      }
    } else {
      window.open(item.contract.pdfUrl, '_blank');
    }
  };

  const handleEdit = (contract: V4Contract) => {
    history.push(`/app/documents/contracts/${contract.id}`);
  };

  const handleRename = (fileId: string, newFilename: string) => {
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files/${fileId}/rename`,
        { filename: newFilename },
        { params: { departmentId: activeDepartmentId } },
      )
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-contracts', userRecordId] });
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
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-contracts', userRecordId] });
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
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-contracts', userRecordId] });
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
      <div className="contracts-list">
        {loading || loadingCustomFiles ? (
          <div className="loading">Loading...</div>
        ) : allItems.length === 0 ? (
          <div className="empty">
            <div className="contracts-empty-message">
              {t('GLOBAL.CONTRACTS_FOLDER_EMPTY_MESSAGE')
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
              const contract = item.contract;
              const menu = (
                <Menu>
                  <Menu.Item key="download" onClick={() => handleDownload(contract.id)}>
                    {t('GLOBAL.DOWNLOAD')}
                  </Menu.Item>
                  <Menu.Item key="edit" onClick={() => handleEdit(contract)}>
                    {t('GLOBAL.EDIT')}
                  </Menu.Item>
                </Menu>
              );

              return (
                <div key={item.id} className="contract-item">
                  <div className="contract-info">
                    <div className="contract-icon">
                      <Icon icon={faFileLines} />
                    </div>
                    <div className="contract-details">
                      <div className="contract-name">
                        {t('GLOBAL.CONTRACT')} #{contract.id}
                        {(contract.renewedFromId || contract.autorenew) && (
                          <span className="renewed-badge">
                            <Icon icon={faArrowsRotate} className="renew-icon" />
                          </span>
                        )}
                      </div>
                      <div className="contract-meta">
                        {contract.creator?.fullName && (
                          <>
                            <span>
                              {t('GLOBAL.CREATED_BY')}: {contract.creator.fullName}
                            </span>
                            <span className="separator">•</span>
                          </>
                        )}
                        <span>
                          {t('general.start')}: {convertUtcToTimezoneDateAndTime(contract.start, activeDepartment, 'L')}
                        </span>
                        {contract.end && (
                          <>
                            <span className="separator">•</span>
                            <span>
                              {t('general.end')}: {convertUtcToTimezoneDateAndTime(contract.end, activeDepartment, 'L')}
                            </span>
                          </>
                        )}
                        {contract.signedAt ? (
                          <>
                            <span className="separator">•</span>
                            <span className="signed-status signed">
                              {t('GLOBAL.SIGNED_ON')}:{' '}
                              {convertUtcToTimezoneDateAndTime(contract.signedAt, activeDepartment)}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="separator">•</span>
                            <span className="signed-status not-signed">{t('GLOBAL.NOT_SIGNED')}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="contract-actions">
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

const DriveContractsListStyled = styled(DriveContractsList)`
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

  .contracts-list {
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
    .contracts-empty-message {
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

  .contract-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px;
    border-bottom: 1px solid #e8e8e8;
    transition: background-color 0.2s;

    &:hover {
      background-color: #fafafa;
    }

    .contract-info {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;

      .contract-icon {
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

      .contract-details {
        flex: 1;
        min-width: 0;

        .contract-name {
          font-size: 14px;
          font-weight: 500;
          color: #202124;
          margin-bottom: 4px;
          display: flex;
          align-items: center;
          gap: 8px;

          .renewed-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 11px;
            color: #666;
            font-weight: normal;

            .renew-icon {
              color: #1890ff;
              font-size: 12px;
            }
          }
        }

        .contract-meta {
          font-size: 12px;
          color: #666;
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;

          .separator {
            color: #ccc;
          }

          .signed-status {
            &.signed {
              color: #52c41a;
            }

            &.not-signed {
              color: #ff7875;
            }
          }
        }
      }
    }

    .contract-actions {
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

export default DriveContractsListStyled;
