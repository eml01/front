import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import { AiReport, IAiUsage } from '@/types/ai';
import { convertUtcToTimezoneDateAndTime } from '@/utils';
import { faEye } from '@fortawesome/free-solid-svg-icons';
import { Button, Modal, Table } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { getAiReportDetails } from '../api';
import ReportResultModal from './report-result-modal';

interface Props {
  visible: boolean;
  onClose: () => void;
  report: AiReport | null;
}

const RecurringReportsModal: React.FC<Props> = ({ visible, onClose, report }) => {
  const { t } = useTranslation();
  const [usageData, setUsageData] = useState<IAiUsage[]>([]);
  const [loading, setLoading] = useState(false);
  const [reportResultVisible, setReportResultVisible] = useState(false);
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [selectedTitle, setSelectedTitle] = useState('');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const { activeDepartment } = useAppState();

  useEffect(() => {
    if (!visible || !report) return;

    setLoading(true);
    getAiReportDetails(report.id)
      .then((resp) => {
        setUsageData(Array.isArray(resp.usages) ? resp.usages : []);
      })
      .finally(() => setLoading(false));
  }, [visible, report?.id]);

  const handleViewReport = (usage: IAiUsage) => {
    try {
      const data = usage.data ? JSON.parse(usage.data) : null;
      if (data && data.response) {
        setSelectedReport(data.response.report);
        setSelectedTitle(data.response.title || 'Ops Copilot');
        setSelectedReportId(report?.id || null);
        setReportResultVisible(true);
      }
    } catch (error) {
      console.error('Failed to parse report data:', error);
    }
  };

  const columns: ColumnsType<IAiUsage> = [
    {
      title: t('AI_REPORTS.RECURRING_MODAL.COLUMNS.ID'),
      dataIndex: 'id',
      className: 'small-row',
      width: 80,
    },
    {
      title: t('AI_REPORTS.RECURRING_MODAL.COLUMNS.GENERATED_ON'),
      dataIndex: 'created_at',
      render: (date: string) => convertUtcToTimezoneDateAndTime(date, activeDepartment, 'LLL'),
    },
    {
      title: t('AI_REPORTS.RECURRING_MODAL.COLUMNS.TOKENS'),
      dataIndex: 'tokens',
      width: 120,
      render: (tokens: number) => tokens?.toLocaleString() || '-',
    },
    {
      title: t('AI_REPORTS.RECURRING_MODAL.COLUMNS.TIME'),
      dataIndex: 'process_time',
      width: 120,
      render: (time: number) => (time / 1000).toFixed(2),
    },
    {
      title: t('AI_REPORTS.RECURRING_MODAL.COLUMNS.STATUS'),
      dataIndex: 'status',
      width: 120,
      render: (status: string) => (
        <StatusTag $status={status}>
          {status === 'success'
            ? t('AI_REPORTS.RECURRING_MODAL.STATUS.SUCCESS')
            : status === 'failed'
            ? t('AI_REPORTS.RECURRING_MODAL.STATUS.FAILED')
            : t('AI_REPORTS.RECURRING_MODAL.STATUS.PENDING')}
        </StatusTag>
      ),
    },
    {
      title: t('AI_REPORTS.RECURRING_MODAL.COLUMNS.ACTIONS'),
      width: 100,
      render: (_, record: IAiUsage) => {
        if (record.status !== 'success') return null;

        return (
          <ActionButton type="ghost" onClick={() => handleViewReport(record)}>
            <Icon icon={faEye} />
          </ActionButton>
        );
      },
    },
  ];

  return (
    <>
      <Modal
        title={t('AI_REPORTS.RECURRING_MODAL.TITLE')}
        visible={visible}
        onCancel={onClose}
        footer={null}
        width={1100}
      >
        <ModalContent>
          <ReportInfo>
            <div>
              <h3>{report?.title}</h3>
              <div style={{ color: '#595959' }}>
                {report?.recurring
                  ? t('AI_REPORTS.RECURRING_MODAL.RECURRING_INFO', {
                      count: report.recurring_count,
                      period: report.recurring_period,
                    })
                  : t('AI_REPORTS.RECURRING_MODAL.ONE_TIME')}
              </div>
            </div>
          </ReportInfo>

          <TableContainer>
            <StyledTable
              dataSource={usageData}
              columns={columns as any}
              rowKey="id"
              loading={loading}
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total) => t('AI_REPORTS.RECURRING_MODAL.TOTAL_REPORTS', { total }),
              }}
            />
          </TableContainer>
        </ModalContent>
      </Modal>

      <ReportResultModal
        visible={reportResultVisible}
        onClose={() => setReportResultVisible(false)}
        report={selectedReport}
        title={selectedTitle}
        reportId={selectedReportId || undefined}
      />
    </>
  );
};

export default RecurringReportsModal;

const ModalContent = styled.div``;

const ReportInfo = styled.div`
  padding: 12px;
  background: #fafafa;
  border-radius: 4px;
  border: 1px solid #d9d9d9;
  margin-bottom: 16px;
`;

const InfoTitle = styled.div`
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 4px;
  background: linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const TableContainer = styled.div``;

const StyledTable = styled(Table)``;

const StatusTag = styled.span<{ $status: string }>`
  padding: 2px 8px;
  border-radius: 2px;
  font-size: 12px;
  font-weight: 500;

  ${({ $status }) => {
    if ($status === 'success') {
      return `
        background: #f6ffed;
        color: #52c41a;
        border: 1px solid #b7eb8f;
      `;
    } else if ($status === 'failed') {
      return `
        background: #fff2f0;
        color: #ff4d4f;
        border: 1px solid #ffccc7;
      `;
    } else {
      return `
        background: #e6f7ff;
        color: #1890ff;
        border: 1px solid #91d5ff;
      `;
    }
  }}
`;

const ActionButton = styled(Button)``;
