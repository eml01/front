import { usePusher } from '@/components/PusherProvider';
import AuthContext from '@/context';
import { useAppState } from '@/hooks/use-app-state';
import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import { extractAllPayslips, getPayslipsHistory, uploadPayslipFile } from '@/pages/app/payslips/api';
import { PayslipFile, PayslipImportLog } from '@/pages/app/payslips/types/payslips.types';
import { convertUtcToTimezoneDateAndTime, handleError } from '@/utils';
import { UploadOutlined } from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DatePicker, message, Modal, Table, Tag, Upload } from 'antd';
import type { RcFile } from 'antd/es/upload';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import Header from './components/Header';

const { MonthPicker } = DatePicker;

interface Props {
  className?: string;
}

const AppTeamPayslipsPage: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { activeDepartmentId, activeDepartment, users } = useAppState();
  const {
    state: { userDetails },
  } = useContext(AuthContext);
  const queryClient = useQueryClient();
  const history = useHistory();
  const pusher = usePusher();

  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState<number | null>(null);
  const [selectedMonthYear, setSelectedMonthYear] = useState<moment.Moment | null>(moment());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const departmentId = activeDepartmentId ? parseInt(activeDepartmentId) : undefined;

  // Removed payslipsData query - we only need history now

  const { data: historyData, isLoading: loadingHistory } = useQuery({
    queryKey: ['get-payslips-history', activeDepartmentId],
    queryFn: () => {
      if (!departmentId) throw new Error('Department ID is required');
      return getPayslipsHistory(departmentId);
    },
    enabled: !!departmentId,
  });

  // Listen to extraction completion event to refresh the history list
  useEffect(() => {
    if (!pusher || !userDetails || !activeDepartmentId) return;

    const channelName = `private-App.User.${userDetails.id}.Department.${activeDepartmentId}`;
    let channel = pusher.channel(channelName);

    if (!channel) {
      channel = pusher.subscribe(channelName);
    }

    // Only listen to the global completion event (when all extracts are done)
    // This event is sent only when payslip_file_id is null and log_id is present
    const handleCompleted = (data: any) => {
      // Only handle global completion (when all jobs are done)
      if (data.log_id && !data.payslip_file_id) {
        queryClient.invalidateQueries({ queryKey: ['get-payslips-history', activeDepartmentId] });
      }
    };

    channel.bind('payslip.extraction.completed', handleCompleted);

    return () => {
      channel.unbind('payslip.extraction.completed', handleCompleted);
    };
  }, [pusher, userDetails, activeDepartmentId, queryClient]);

  const handleImportClick = (record: PayslipImportLog) => {
    history.push(`/app/team/payslips/import/${record.id}`);
  };

  const handleFileSelect = (file: RcFile) => {
    setSelectedFile(file as File);
    return false; // Prevent default upload
  };

  const handleUpload = async () => {
    if (!selectedFile || !selectedMonthYear || !departmentId || !activeDepartment?.country) {
      message.error(t('PAYSLIPS.UPLOAD.ERROR_MISSING_FIELDS'));
      return;
    }

    setUploading(true);
    try {
      const monthYear = selectedMonthYear.format('MM_YYYY');
      const country = activeDepartment.country || activeDepartment.countryCode || 'FR';
      const response = await uploadPayslipFile(selectedFile, departmentId, monthYear, country);

      if (response.success) {
        const logId = response.data.log_id || response.log_id;
        message.success(t('PAYSLIPS.UPLOAD.SUCCESS'));
        setUploadModalVisible(false);
        setSelectedFile(null);
        queryClient.invalidateQueries({ queryKey: ['get-payslips-history'] });
      }
    } catch (error: any) {
      handleError(error);
    } finally {
      setUploading(false);
    }
  };

  const handleExtractAll = async (logId: number) => {
    if (!departmentId) return;

    setExtracting(logId);
    try {
      const response = await extractAllPayslips(logId, departmentId, 50);
      if (response.success) {
        message.success(
          t('PAYSLIPS.EXTRACT_ALL.SUCCESS', {
            successful: response.data.stats.successful,
            failed: response.data.stats.failed,
          }),
        );
        queryClient.invalidateQueries({ queryKey: ['get-payslips-history'] });
        queryClient.invalidateQueries({ queryKey: ['get-payslips-by-log'] });
      }
    } catch (error: any) {
      handleError(error);
    } finally {
      setExtracting(null);
    }
  };

  return (
    <ContainerView className={className}>
      <Helmet>
        <title>{t('PAYSLIPS.TITLE')} - Shyfter</title>
      </Helmet>

      <TableView>
        <Header
          onUploadClick={() => setUploadModalVisible(true)}
          selectedStatus={[]}
          onStatusChange={() => {}}
          selectedRecordId={undefined}
          onRecordIdChange={() => {}}
          users={users.map((user) => ({
            recordId: user.recordId ?? undefined,
            displayName: user.displayName,
          }))}
        />

        <Table
          dataSource={historyData?.data || []}
          rowKey="id"
          loading={loadingHistory}
          onRow={(record) => ({
            onClick: () => handleImportClick(record),
            style: { cursor: 'pointer' },
          })}
          pagination={{
            position: ['bottomRight'],
            showSizeChanger: true,
            defaultPageSize: 50,
            pageSizeOptions: ['20', '50', '100', '200'],
            showTotal: (total, range) => `${range[0]}-${range[1]} ${t('GLOBAL.OF')} ${total} ${t('GLOBAL.ITEMS')}`,
          }}
          columns={[
            {
              title: '#',
              dataIndex: 'id',
              width: 80,
            },
            {
              title: t('PAYSLIPS.HISTORY.FILENAME'),
              dataIndex: 'original_filename',
            },
            {
              title: t('PAYSLIPS.HISTORY.PERIOD'),
              dataIndex: 'month_year',
              render: (monthYear: string) => monthYear.replace('_', '/'),
            },
            {
              title: t('PAYSLIPS.COLUMNS.TOTAL_PAGES'),
              dataIndex: 'total_pages',
              align: 'right',
              render: (pages: number) => pages || 0,
            },
            {
              title: t('PAYSLIPS.HISTORY.SUCCESSFUL'),
              dataIndex: 'successful',
              align: 'right',
              render: (count: number) => count || 0,
            },
            {
              title: t('PAYSLIPS.HISTORY.FAILED'),
              dataIndex: 'failed',
              align: 'right',
              render: (count: number) => count || 0,
            },
            {
              title: t('GLOBAL.STATUS'),
              dataIndex: 'status',
              width: 150,
              render: (status: string, record: PayslipImportLog) => {
                // Vérifier si au moins un payslip est en pending_extraction
                const hasPendingExtraction = Array.isArray(record.details)
                  ? record.details.some((payslip: PayslipFile) => payslip.status === 'pending_extraction')
                  : false;

                // Si au moins un payslip est en pending_extraction, afficher Generating
                if (hasPendingExtraction || status === 'processing') {
                  return <Tag color="processing">{t('PAYSLIPS.EXTRACTION_STATUS.GENERATING')}</Tag>;
                }
                // Si status est completed ou failed, afficher Completed
                if (status === 'completed' || status === 'failed') {
                  return <Tag color="success">{t('PAYSLIPS.EXTRACTION_STATUS.COMPLETED')}</Tag>;
                }
                // Default to Completed
                return <Tag color="success">{t('PAYSLIPS.EXTRACTION_STATUS.COMPLETED')}</Tag>;
              },
            },
            {
              title: t('PAYSLIPS.COLUMNS.CREATED_AT'),
              dataIndex: 'created_at',
              render: (date: string) => convertUtcToTimezoneDateAndTime(date, activeDepartment, 'L'),
            },
          ]}
        />
      </TableView>

      <Modal
        title={t('PAYSLIPS.UPLOAD.TITLE')}
        visible={uploadModalVisible}
        onCancel={() => {
          setUploadModalVisible(false);
          setSelectedFile(null);
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setUploadModalVisible(false);
              setSelectedFile(null);
            }}
          >
            {t('GLOBAL.CANCEL')}
          </Button>,
          <Button
            key="upload"
            type="primary"
            loading={uploading}
            onClick={handleUpload}
            disabled={!selectedFile || !selectedMonthYear || !activeDepartment?.country}
          >
            {t('PAYSLIPS.UPLOAD.TITLE')}
          </Button>,
        ]}
      >
        <div style={{ marginBottom: 16 }}>
          <Upload beforeUpload={handleFileSelect} accept=".pdf" maxCount={1} showUploadList={true}>
            <Button icon={<UploadOutlined />} disabled={uploading}>
              {t('PAYSLIPS.UPLOAD.SELECT_FILE')}
            </Button>
          </Upload>
          {selectedFile && (
            <div style={{ marginTop: 8, color: '#52c41a' }}>
              {t('PAYSLIPS.UPLOAD.FILE_SELECTED')}: {selectedFile.name}
            </div>
          )}
        </div>
        <div style={{ marginTop: 16 }}>
          <div style={{ marginBottom: 16 }}>
            <label>{t('PAYSLIPS.UPLOAD.MONTH_YEAR')}</label>
            <MonthPicker
              style={{ width: '100%', marginTop: 8 }}
              value={selectedMonthYear}
              onChange={setSelectedMonthYear}
              format="MM/YYYY"
            />
          </div>
        </div>
      </Modal>
    </ContainerView>
  );
};

export default styled(AppTeamPayslipsPage)``;
