import { useAppState } from '@/hooks/use-app-state';
import TableView from '@/layouts/TableView';
import FilesListItem from '@/pages/app/team/collaborators/collaborator/overview/documents/components/FilesListItem';
import { handleError } from '@/utils';
import { UploadOutlined } from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, message, Pagination, Upload } from 'antd';
import { RcFile } from 'antd/es/upload/interface';
import axios from 'axios';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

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

type Props = {
  className?: string;
  userRecordId?: string;
};

const PayslipsList = ({ className, userRecordId }: Props) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { activeDepartmentId, activeDepartment } = useAppState();
  const queryClient = useQueryClient();
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [files, setFiles] = useState<File[]>([]);
  const [loadingUpload, setLoadingUpload] = useState<boolean>(false);

  const { data: customFilesData, isLoading: loading } = useQuery({
    queryKey: ['get-custom-files-payslips', userRecordId],
    queryFn: async () => {
      if (!userRecordId) throw new Error('User record ID is required');
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files?departmentId=${activeDepartmentId}`,
      );
      return response.data || [];
    },
    enabled: !!userRecordId,
  });

  // Filter payslips from custom-files and sort by date (most recent first)
  const payslipsData = useMemo(() => {
    if (!customFilesData) return [];
    const filtered = customFilesData.filter((file: any) => file.type === 'payslip');
    // Sort by created_at descending (most recent first)
    return filtered.sort((a: any, b: any) => {
      const dateA = new Date(a.created_at || a.createdAt || 0).getTime();
      const dateB = new Date(b.created_at || b.createdAt || 0).getTime();
      return dateB - dateA;
    });
  }, [customFilesData]);

  useEffect(() => {
    if (files.length === 0) return;
    uploadFiles();
    setFiles([]);
  }, [files]);

  const uploadFiles = () => {
    if (!userRecordId || !activeDepartmentId) return;

    setLoadingUpload(true);
    const formData = new FormData();

    files.forEach((file) => {
      formData.append('files[]', file);
    });
    formData.append('type', 'payslip');
    formData.append('secured', '1');

    axios({
      url: `${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files`,
      method: 'POST',
      data: formData,
      params: {
        departmentId: activeDepartmentId,
      },
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      withCredentials: true,
    })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-payslips', userRecordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-count-drive', userRecordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-folder-view', userRecordId] });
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

  const beforeUpload = (file: RcFile, files: RcFile[]) => {
    handleUpload(files);
    return false;
  };

  const handleDelete = (fileId: string) => {
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/users/${userRecordId}/custom-files/${fileId}`)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-payslips', userRecordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-count-drive', userRecordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-folder-view', userRecordId] });
        message.success(t('USERS.CUSTOM_FILE_DELETED'));
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const handleDownload = (fileId: string) => {
    const file = payslipsData.find((f: any) => f.id === fileId);
    if (file?.url) {
      window.open(file.url, '_blank');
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
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-payslips', userRecordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-count-drive', userRecordId] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-folder-view', userRecordId] });
        message.success(t('GLOBAL.FILE_RENAMED_SUCCESSFULLY'));
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const handlePaginationChange = (page: number, size?: number) => {
    setCurrentPage(page);
    if (size) {
      setPageSize(size);
    }
  };

  const paginatedFiles = payslipsData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <TableView className={className}>
      <header style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <div>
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
      <div className="payslips-list">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : payslipsData.length === 0 ? (
          <div className="empty">
            <div className="payslips-empty-message">
              {t('GLOBAL.PAYSLIPS_FOLDER_EMPTY_MESSAGE')
                .split('\n')
                .map((line, index) => (
                  <p key={index}>{line}</p>
                ))}
            </div>
          </div>
        ) : (
          paginatedFiles.map((file: any) => (
            <FilesListItem
              key={file.id}
              file={file}
              onDelete={handleDelete}
              onDownload={handleDownload}
              onRename={handleRename}
            />
          ))
        )}
      </div>
      {payslipsData.length > 0 && Math.ceil(payslipsData.length / pageSize) >= 2 && (
        <div className="pagination-container">
          <Pagination
            current={currentPage}
            pageSize={pageSize}
            total={payslipsData.length}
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

export default styled(PayslipsList)`
  .payslips-list {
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
    .payslips-empty-message {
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
