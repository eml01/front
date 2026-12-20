import Icon from '@/components/icon/Icon';
import { usePusher } from '@/components/PusherProvider';
import AuthContext from '@/context';
import { useAppState } from '@/hooks/use-app-state';
import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import colors from '@/styles/colors';
import { formatPrice, handleError } from '@/utils';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { faArrowsRotate, faCircleCheck, faDownload, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, message, Modal, Select, Table, Tag, Tooltip } from 'antd';
import { ColumnsType } from 'antd/es/table';
import axios from 'axios';
import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { approvePayslip, assignPayslip, extractPayslip, getPayslipLog, PayslipStatus, unapprovePayslip } from '../api';
import { PayslipFile } from '../types/payslips.types';
import PayslipDetectionNotice, { PayslipDetectionMarker } from './PayslipDetectionNotice';

type Props = {
  className?: string;
  userRecordId?: string;
};

const PayslipImportDetail = ({ className, userRecordId }: Props) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { activeDepartmentId, activeDepartment } = useAppState();
  const {
    state: { userDetails },
  } = useContext(AuthContext);
  const history = useHistory();
  const { logId } = useParams<{ logId: string }>();
  const queryClient = useQueryClient();
  const pusher = usePusher();
  const [extracting, setExtracting] = useState(false);
  const [extractingPayslipId, setExtractingPayslipId] = useState<number | null>(null);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState<PayslipFile | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [approving, setApproving] = useState(false);
  const [unapproving, setUnapproving] = useState(false);
  const [approvingMultiple, setApprovingMultiple] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 50 });

  const departmentId = activeDepartmentId ? parseInt(activeDepartmentId) : undefined;

  // Fetch import log details (which now includes payslips)
  const { data: importLog, isLoading: loadingLog } = useQuery({
    queryKey: ['get-payslip-log', logId],
    queryFn: () => getPayslipLog(parseInt(logId)),
    enabled: !!logId,
  });

  // Use payslips directly from the log response
  const payslips = useMemo(() => {
    if (!importLog?.data?.payslips) return [];
    return importLog.data.payslips;
  }, [importLog?.data?.payslips]);

  // Check if extraction is in progress based on log status
  useEffect(() => {
    if (!importLog?.data) return;

    const status = importLog.data.status;

    // Show extraction modal if status is 'processing' (extraction in progress)
    // The status is 'processing' when the PDF is being split and payslips are being extracted
    // Once status is 'completed' or 'failed', all extractions are done
    if (status === 'processing') {
      setExtracting(true);
    } else if (status === 'completed' || status === 'failed') {
      setExtracting(false);
    }
  }, [importLog?.data?.status]);

  const getStatusTag = (status: PayslipStatus) => {
    const statusConfig: Record<PayslipStatus, { color: string; label: string }> = {
      pending_extraction: { color: 'orange', label: t('PAYSLIPS.STATUS.PENDING_EXTRACTION') },
      pending: { color: 'warning', label: t('PAYSLIPS.STATUS.PENDING') },
      auto_assigned: { color: 'blue', label: t('PAYSLIPS.STATUS.AUTO_ASSIGNED') },
      manually_assigned: { color: 'cyan', label: t('PAYSLIPS.STATUS.MANUALLY_ASSIGNED') },
      rejected: { color: 'red', label: t('PAYSLIPS.STATUS.REJECTED') },
      approved: { color: 'green', label: t('PAYSLIPS.STATUS.APPROVED') },
    };

    const config = statusConfig[status] || { color: 'default', label: status };
    return <Tag color={config.color}>{config.label}</Tag>;
  };

  const handleDownload = useCallback(
    async (payslip: PayslipFile) => {
      try {
        const downloadUrl = `${process.env.REACT_APP_API_URL}/v3/payslips/${payslip.id}/download`;
        try {
          const response = await axios.get(downloadUrl, {
            params: {
              departmentId: activeDepartmentId,
            },
            responseType: 'blob',
          });

          const blob = new Blob([response.data], { type: 'application/pdf' });
          const link = document.createElement('a');
          link.href = window.URL.createObjectURL(blob);
          link.download = payslip.pdf_filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(link.href);
        } catch (apiError) {
          if (payslip.pdf_url) {
            const fullUrl = payslip.pdf_url.startsWith('http')
              ? payslip.pdf_url
              : `${process.env.REACT_APP_API_URL}/${payslip.pdf_url}`;
            window.open(fullUrl, '_blank');
          } else {
            handleError(apiError);
          }
        }
      } catch (error) {
        handleError(error);
      }
    },
    [activeDepartmentId],
  );

  const handleBack = () => {
    history.push('/app/team/payslips');
  };

  // Fetch users for assignment
  useEffect(() => {
    if (!assignModalVisible || !departmentId) return;

    setLoadingUsers(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users`, {
        params: {
          departmentId: departmentId,
        },
      })
      .then((response) => {
        setUsers(response.data.users || []);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingUsers(false);
      });
  }, [assignModalVisible, departmentId]);

  const handleAssignClick = useCallback((payslip: PayslipFile) => {
    setSelectedPayslip(payslip);
    setSelectedUserId(payslip.record_id ? String(payslip.record_id) : '');
    setAssignModalVisible(true);
  }, []);

  const handleAssign = useCallback(async () => {
    if (!selectedPayslip || !selectedUserId || !departmentId) return;

    setAssigning(true);
    try {
      await assignPayslip(selectedPayslip.id, parseInt(selectedUserId), true);
      message.success(t('PAYSLIPS.ASSIGN.SUCCESS'));
      setAssignModalVisible(false);
      setSelectedPayslip(null);
      setSelectedUserId('');
      // Refresh payslips list to remove assigned payslips
      queryClient.invalidateQueries({ queryKey: ['get-payslip-log', logId] });
      queryClient.invalidateQueries({ queryKey: ['get-payslips-by-log'] });
      queryClient.invalidateQueries({ queryKey: ['get-payslips-list'] });
      queryClient.invalidateQueries({ queryKey: ['recent-payslips'] });
    } catch (error: any) {
      handleError(error);
    } finally {
      setAssigning(false);
    }
  }, [selectedPayslip, selectedUserId, departmentId, t, queryClient, logId]);

  const handleApprove = useCallback(
    async (payslip: PayslipFile) => {
      if (!departmentId) return;

      setApproving(true);
      try {
        await approvePayslip(payslip.id, departmentId);
        message.success(t('PAYSLIPS.APPROVE.SUCCESS'));
        // Refresh payslips list to remove approved payslips
        queryClient.invalidateQueries({ queryKey: ['get-payslip-log', logId] });
        queryClient.invalidateQueries({ queryKey: ['get-payslips-by-log'] });
        queryClient.invalidateQueries({ queryKey: ['get-payslips-list'] });
        queryClient.invalidateQueries({ queryKey: ['recent-payslips'] });
      } catch (error: any) {
        handleError(error);
      } finally {
        setApproving(false);
      }
    },
    [departmentId, t, queryClient, logId],
  );

  const handleUnapprove = useCallback(
    async (payslip: PayslipFile) => {
      if (!departmentId) return;

      setUnapproving(true);
      try {
        await unapprovePayslip(payslip.id, departmentId);
        message.success(t('PAYSLIPS.UNAPPROVE.SUCCESS'));
        // Refresh payslips list
        queryClient.invalidateQueries({ queryKey: ['get-payslip-log', logId] });
        queryClient.invalidateQueries({ queryKey: ['get-payslips-by-log'] });
        queryClient.invalidateQueries({ queryKey: ['get-payslips-list'] });
        queryClient.invalidateQueries({ queryKey: ['recent-payslips'] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-payslips'] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-count-drive'] });
        queryClient.invalidateQueries({ queryKey: ['get-custom-files-folder-view'] });
      } catch (error: any) {
        handleError(error);
      } finally {
        setUnapproving(false);
      }
    },
    [departmentId, t, queryClient, logId],
  );

  const handleApproveMultiple = useCallback(async () => {
    if (!departmentId || selectedRowKeys.length === 0) return;

    // Filtrer les payslips sélectionnés pour ne garder que ceux avec le statut auto_assigned
    const selectedPayslips = payslips.filter(
      (p) => selectedRowKeys.includes(p.id) && p.status === 'auto_assigned' && p.extraction_data,
    );

    if (selectedPayslips.length === 0) {
      message.warning(t('PAYSLIPS.APPROVE.NO_VALID_SELECTION'));
      return;
    }

    setApprovingMultiple(true);
    try {
      // Approuver tous les payslips en parallèle
      await Promise.all(selectedPayslips.map((payslip) => approvePayslip(payslip.id, departmentId)));
      message.success(t('PAYSLIPS.APPROVE.MULTIPLE_SUCCESS', { count: selectedPayslips.length }));
      setSelectedRowKeys([]);
      // Refresh payslips list to remove approved payslips
      queryClient.invalidateQueries({ queryKey: ['get-payslip-log', logId] });
      queryClient.invalidateQueries({ queryKey: ['get-payslips-by-log'] });
      queryClient.invalidateQueries({ queryKey: ['get-payslips-list'] });
      queryClient.invalidateQueries({ queryKey: ['recent-payslips'] });
    } catch (error: any) {
      handleError(error);
    } finally {
      setApprovingMultiple(false);
    }
  }, [departmentId, selectedRowKeys, payslips, t, queryClient, logId]);

  const handleExtract = useCallback(
    async (payslip: PayslipFile) => {
      if (!departmentId) return;

      setExtractingPayslipId(payslip.id);
      try {
        await extractPayslip(payslip.id, departmentId);
        message.success(t('PAYSLIPS.EXTRACT.SUCCESS'));
        // Refresh payslips list
        queryClient.invalidateQueries({ queryKey: ['get-payslip-log', logId] });
        queryClient.invalidateQueries({ queryKey: ['get-payslips-by-log'] });
      } catch (error: any) {
        handleError(error);
      } finally {
        setExtractingPayslipId(null);
      }
    },
    [departmentId, t, queryClient, logId],
  );

  // Listen to extraction completion event to refresh the page
  useEffect(() => {
    if (!pusher || !userDetails || !activeDepartmentId || !logId) return;

    // Subscribe to the channel if not already subscribed
    const channelName = `private-App.User.${userDetails.id}.Department.${activeDepartmentId}`;
    let channel = pusher.channel(channelName);

    if (!channel) {
      channel = pusher.subscribe(channelName);
    }

    // Only listen to the global completion event (when all extracts are done)
    // This event is sent only when payslip_file_id is null and log_id is present
    const handleCompleted = (data: any) => {
      if (data.log_id && parseInt(data.log_id) === parseInt(logId || '') && !data.payslip_file_id) {
        // Refresh all queries when extraction is complete
        queryClient.invalidateQueries({ queryKey: ['get-payslip-log', logId] });
        queryClient.invalidateQueries({ queryKey: ['get-payslips-history'] });

        // The status check useEffect will handle setting extracting to false
        // when the log status changes to completed/failed
      }
    };

    // Bind event
    channel.bind('payslip.extraction.completed', handleCompleted);

    return () => {
      channel.unbind('payslip.extraction.completed', handleCompleted);
    };
  }, [pusher, userDetails, activeDepartmentId, logId, queryClient]);

  // Extraction is now automatic after upload, no need for manual extraction

  const columns: ColumnsType<PayslipFile> = useMemo(
    () => [
      {
        title: '#',
        dataIndex: 'id',
        width: 80,
      },
      {
        title: t('PAYSLIPS.COLUMNS.PERIOD'),
        dataIndex: 'period_month',
        render: (month: string, record: PayslipFile) => {
          if (month && record.period_year) {
            return `${month}/${record.period_year}`;
          }
          return '-';
        },
      },
      {
        title: t('PAYSLIPS.COLUMNS.NAME'),
        dataIndex: 'full_name',
        render: (name: string) => name || '-',
      },
      {
        title: t('PAYSLIPS.COLUMNS.GROSS_AMOUNT'),
        dataIndex: 'gross_amount',
        align: 'right',
        render: (amount: number) => {
          if (amount) {
            return formatPrice(amount, activeDepartment, 2);
          }
          return '-';
        },
      },
      {
        title: t('PAYSLIPS.COLUMNS.NET_AMOUNT'),
        dataIndex: 'net_amount',
        align: 'right',
        render: (amount: number) => {
          if (amount) {
            return formatPrice(amount, activeDepartment, 2);
          }
          return '-';
        },
      },
      {
        title: t('PAYSLIPS.COLUMNS.STATUS'),
        dataIndex: 'status',
        render: (status: PayslipStatus, record: PayslipFile) => (
          <span style={{ whiteSpace: 'nowrap' }}>
            {getStatusTag(status)}
            <PayslipDetectionMarker payslip={record} />
          </span>
        ),
      },
      {
        title: t('GLOBAL.ACTIONS'),
        width: 200,
        render: (_, record: PayslipFile) => {
          const isReadOnly = ['approved', 'rejected', 'manually_assigned'].includes(record.status);

          return (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {!isReadOnly && record.status === 'pending' && (
                <Tooltip title={t('PAYSLIPS.ACTIONS.ASSIGN')}>
                  <Button type="ghost" onClick={() => handleAssignClick(record)} disabled={!record.extraction_data}>
                    <Icon icon={faUserPlus} style={{ color: colors.blueLightPastel }} />
                  </Button>
                </Tooltip>
              )}
              {!isReadOnly && record.status === 'pending_extraction' && (
                <Tooltip title={t('PAYSLIPS.ACTIONS.EXTRACT')}>
                  <Button
                    type="ghost"
                    onClick={() => handleExtract(record)}
                    disabled={extractingPayslipId === record.id}
                    loading={extractingPayslipId === record.id}
                  >
                    <Icon icon={faArrowsRotate} style={{ color: colors.purple }} />
                  </Button>
                </Tooltip>
              )}
              {!isReadOnly && record.status === 'auto_assigned' && (
                <Tooltip title={t('PAYSLIPS.APPROVE.TITLE')}>
                  <Button
                    type="ghost"
                    onClick={() => handleApprove(record)}
                    disabled={!record.extraction_data || approving}
                    loading={approving}
                  >
                    <Icon icon={faCircleCheck} style={{ color: colors.grey }} />
                  </Button>
                </Tooltip>
              )}
              {record.status === 'approved' && (
                <Tooltip title={t('PAYSLIPS.UNAPPROVE.TITLE')}>
                  <Button
                    type="ghost"
                    onClick={() => handleUnapprove(record)}
                    disabled={unapproving}
                    loading={unapproving}
                  >
                    <Icon icon={faCircleCheck} style={{ color: colors.green }} />
                  </Button>
                </Tooltip>
              )}
              {record.status === 'manually_assigned' && (
                <Tooltip title={t('PAYSLIPS.UNAPPROVE.TITLE')}>
                  <Button
                    type="ghost"
                    onClick={() => handleUnapprove(record)}
                    disabled={unapproving}
                    loading={unapproving}
                  >
                    <Icon icon={faCircleCheck} style={{ color: colors.green }} />
                  </Button>
                </Tooltip>
              )}
              <Tooltip title={t('PAYSLIPS.DOWNLOAD')}>
                <Button type="ghost" onClick={() => handleDownload(record)} disabled={!record.pdf_url}>
                  <Icon icon={faDownload} style={{ color: '#000000' }} />
                </Button>
              </Tooltip>
            </div>
          );
        },
      },
    ],
    [
      t,
      activeDepartment,
      approving,
      unapproving,
      extractingPayslipId,
      handleApprove,
      handleUnapprove,
      handleAssignClick,
      handleExtract,
      handleDownload,
      getStatusTag,
      colors,
    ],
  );

  return (
    <ContainerView className={className}>
      <TableView>
        <div className="import-header">
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={handleBack}
            className="back-button"
            disabled={extracting}
          >
            {t('GLOBAL.BACK')}
          </Button>
          {importLog?.data && (
            <div className="import-info">
              <h3>{importLog.data.original_filename}</h3>
              <div className="import-meta">
                <span>
                  {t('PAYSLIPS.HISTORY.PERIOD')}: {importLog.data.month_year}
                </span>
                <span className="separator">•</span>
                <span>
                  {importLog.data.total_pages === 0 || importLog.data.total_pages === 1
                    ? t('PAYSLIPS.COLUMNS.TOTAL_PAGES')
                    : t('PAYSLIPS.COLUMNS.TOTAL_PAGES_PLURAL')}
                  : {importLog.data.total_pages}
                </span>
                <span className="separator">•</span>
                <span>
                  {importLog.data.failed === 0 || importLog.data.failed === 1
                    ? t('PAYSLIPS.COLUMNS.FAILED')
                    : t('PAYSLIPS.COLUMNS.FAILED_PLURAL')}
                  : {importLog.data.failed}
                </span>
                <span className="separator">•</span>
                <span>
                  {importLog.data.rejected === 0 || importLog.data.rejected === 1
                    ? t('PAYSLIPS.COLUMNS.REJECTED')
                    : t('PAYSLIPS.COLUMNS.REJECTED_PLURAL')}
                  : {importLog.data.rejected}
                </span>
                <span className="separator">•</span>
                <span>
                  {(() => {
                    const extractedCount = payslips.filter((p) => p.status !== 'pending_extraction').length;
                    return extractedCount === 0 || extractedCount === 1
                      ? t('PAYSLIPS.COLUMNS.DOCUMENT')
                      : t('PAYSLIPS.COLUMNS.DOCUMENT_PLURAL');
                  })()}
                  : {payslips.filter((p) => p.status !== 'pending_extraction').length}
                </span>
              </div>
            </div>
          )}
          <div className="header-actions">
            {(() => {
              const validSelectedCount = payslips.filter(
                (p) => selectedRowKeys.includes(p.id) && p.status === 'auto_assigned' && p.extraction_data,
              ).length;
              return validSelectedCount > 0 ? (
                <Button
                  type="primary"
                  icon={<Icon icon={faCircleCheck} style={{ color: colors.green }} />}
                  onClick={handleApproveMultiple}
                  loading={approvingMultiple}
                  disabled={approvingMultiple}
                >
                  {t('PAYSLIPS.APPROVE.MULTIPLE', { count: validSelectedCount })}
                </Button>
              ) : null;
            })()}
          </div>
        </div>
        <PayslipDetectionNotice payslips={payslips} />
        <div className="table-container" style={{ position: 'relative' }}>
          <Table
            dataSource={payslips}
            columns={columns}
            rowKey="id"
            loading={loadingLog}
            rowSelection={{
              selectedRowKeys,
              onChange: (keys) => {
                setSelectedRowKeys(keys);
              },
              getCheckboxProps: (record: PayslipFile) => ({
                disabled: record.status !== 'auto_assigned' || !record.extraction_data,
              }),
            }}
            pagination={{
              position: ['bottomRight'],
              showSizeChanger: true,
              current: pagination.current,
              pageSize: pagination.pageSize,
              pageSizeOptions: ['10', '20', '50', '100'],
              total: payslips.length,
              showTotal: (total, range) => `${range[0]}-${range[1]} ${t('GLOBAL.OF')} ${total} ${t('GLOBAL.ITEMS')}`,
              onChange: (page, pageSize) => {
                setPagination({ current: page, pageSize: pageSize || 50 });
              },
              onShowSizeChange: (current, size) => {
                setPagination({ current: 1, pageSize: size });
              },
            }}
          />
          {/* Overlay that blocks only the table during extraction */}
          {extracting && (
            <div className="extraction-overlay">
              <div className="extraction-modal-content">
                <div className="extraction-title">{t('PAYSLIPS.EXTRACT_ALL.EXTRACTING')}</div>
                <div className="extraction-description">
                  {t('PAYSLIPS.EXTRACT_ALL.EXTRACTION_IN_PROGRESS_DESCRIPTION')}
                </div>
                <Button type="primary" onClick={handleBack} className="extraction-go-back-button">
                  {t('PAYSLIPS.EXTRACT_ALL.GO_BACK')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </TableView>

      {/* Assign User Modal */}
      <Modal
        title={t('PAYSLIPS.ASSIGN.USER')}
        visible={assignModalVisible}
        onCancel={() => {
          setAssignModalVisible(false);
          setSelectedPayslip(null);
          setSelectedUserId('');
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setAssignModalVisible(false);
              setSelectedPayslip(null);
              setSelectedUserId('');
            }}
          >
            {t('GLOBAL.CANCEL')}
          </Button>,
          <Button key="assign" type="primary" loading={assigning} onClick={handleAssign} disabled={!selectedUserId}>
            {t('GLOBAL.CONFIRM')}
          </Button>,
        ]}
      >
        <div style={{ marginBottom: 16 }}>
          <p>{t('PAYSLIPS.ASSIGN.DESCRIPTION')}</p>
          {selectedPayslip && (
            <p style={{ fontWeight: 500 }}>
              {selectedPayslip.first_name} {selectedPayslip.last_name} - {selectedPayslip.period_month}/
              {selectedPayslip.period_year}
            </p>
          )}
        </div>
        <Select
          style={{ width: '100%' }}
          placeholder={t('PAYSLIPS.ASSIGN.SELECT_USER')}
          loading={loadingUsers}
          showSearch
          value={selectedUserId || undefined}
          onChange={(value) => setSelectedUserId(value)}
          optionFilterProp="label"
          filterOption={(input, option) =>
            (option?.label as string)?.toLowerCase().includes(input.toLowerCase()) || false
          }
        >
          {users.map((user) => (
            <Select.Option key={user.recordId} value={String(user.recordId)} label={user.displayName}>
              {user.displayName}
            </Select.Option>
          ))}
        </Select>
      </Modal>
    </ContainerView>
  );
};

const PayslipImportDetailStyled = styled(PayslipImportDetail)`
  .import-header {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 24px;
    padding: 16px 24px;
    border-bottom: 1px solid #e0e0e0;
    background: #fff;
    border-radius: 4px;

    .back-button {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px;
    }

    .import-info {
      flex: 1;
      min-width: 0;

      h3 {
        margin: 0 0 8px 0;
        font-size: 18px;
        font-weight: 600;
        color: #202124;
        word-break: break-word;
      }

      .import-meta {
        font-size: 14px;
        color: #666;
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;

        .separator {
          color: #ccc;
        }

        .extraction-progress {
          color: #1890ff;
          font-weight: 500;
        }
      }
    }

    .header-actions {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }

  .table-container {
    position: relative;
  }

  .extraction-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.65);
    backdrop-filter: blur(2px);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: all;
  }

  .extraction-modal-content {
    background-color: #f5f5f5;
    border-radius: 8px;
    padding: 48px;
    max-width: 500px;
    text-align: center;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

    .extraction-title {
      font-size: 20px;
      font-weight: 600;
      color: #202124;
      margin-bottom: 16px;
    }

    .extraction-description {
      font-size: 14px;
      color: #666;
      line-height: 1.6;
      margin-bottom: 24px;
    }

    .extraction-go-back-button {
      margin-top: 16px;
    }

    .extraction-progress-container {
      margin-top: 24px;

      .ant-progress {
        margin-bottom: 12px;
      }

      .extraction-progress-text {
        font-size: 13px;
        color: #999;
        margin-top: 8px;
      }
    }
  }
`;

export default PayslipImportDetailStyled;
