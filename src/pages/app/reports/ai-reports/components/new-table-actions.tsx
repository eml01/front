import Icon from '@/components/icon/Icon';
import { client } from '@/ReactQueryProvider';
import { AiReport } from '@/types/ai';
import { faEnvelope, faEye, faFilePdf, faGear, faTrash } from '@fortawesome/free-solid-svg-icons';
import { Button, Modal, Tooltip, message } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { deleteAiReport, getAiReportDetails } from '../api';
import EditReportModal from './edit-report-modal';
import RecurringReportsModal from './recurring-reports-modal';
import ReportResultModal from './report-result-modal';
import SendEmailModal from './send-email-modal';

interface Props {
  className?: string;
  report: AiReport;
}

const NewTableActions: React.FC<Props> = ({ className, report }) => {
  const { t } = useTranslation();
  const [reportResultVisible, setReportResultVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [sendEmailVisible, setSendEmailVisible] = useState(false);
  const [recurringReportsVisible, setRecurringReportsVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [selectedTitle, setSelectedTitle] = useState('');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  const onViewReport = async () => {
    if (report.recurring) {
      // For recurring reports, show the history modal
      setRecurringReportsVisible(true);
    } else {
      // For one-time reports, fetch and display the report
      try {
        // Assuming the report data is stored somewhere accessible
        // You might need to fetch it from the API
        const { getAiReportDetails } = await import('../api');
        const details = await getAiReportDetails(report.id);

        if (details.usages && details.usages.length > 0 && details.usages[0].data) {
          const data = JSON.parse(details.usages[0].data);
          setSelectedReport(data.response?.report || null);
          setSelectedTitle(data.response?.title || report.title);
          setSelectedReportId(report.id);
          setReportResultVisible(true);
        } else {
          message.warning(t('AI_REPORTS.MESSAGES.CONTENT_NOT_AVAILABLE'));
        }
      } catch (error) {
        message.error(t('AI_REPORTS.MESSAGES.FAILED_LOAD'));
      }
    }
  };

  const onEditSettings = () => {
    setEditModalVisible(true);
  };

  const onSendEmail = () => {
    setSendEmailVisible(true);
  };

  const onGeneratePdf = async () => {
    setGeneratingPdf(true);
    try {
      const details = await getAiReportDetails(report.id);
      if (details.usages && details.usages.length > 0 && details.usages[0].pdf_url) {
        window.open(details.usages[0].pdf_url, '_blank');
      }
    } catch (error: any) {
      message.error(error?.message || t('AI_REPORTS.MESSAGES.FAILED_PDF'));
    } finally {
      setGeneratingPdf(false);
    }
  };

  const onDeleteReport = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('AI_REPORTS.DELETE.TITLE'),
      content: t('AI_REPORTS.DELETE.CONTENT', { title: report.title || 'this report' }),
      okText: t('AI_REPORTS.DELETE.OK'),
      okType: 'danger',
      cancelText: t('AI_REPORTS.DELETE.CANCEL'),
      onOk: async () => {
        setDeleting(true);
        try {
          await deleteAiReport(report.id);
          message.success(t('AI_REPORTS.MESSAGES.REPORT_DELETED'));
          client.invalidateQueries({ queryKey: ['get-ai-reports'] });
        } catch (error: any) {
          message.error(error?.message || t('AI_REPORTS.MESSAGES.FAILED_DELETE'));
        } finally {
          setDeleting(false);
        }
      },
    });
  };

  return (
    <>
      <div className={className} style={{ justifySelf: 'flex-end', gap: 8 }}>
        <Tooltip title={t('AI_REPORTS.ACTIONS.VIEW_REPORT')}>
          <ActionButton type="ghost" $variant="view" onClick={onViewReport}>
            <Icon icon={faEye} />
          </ActionButton>
        </Tooltip>

        <Tooltip title={t('AI_REPORTS.ACTIONS.EDIT_SETTINGS')}>
          <ActionButton type="ghost" $variant="settings" onClick={onEditSettings}>
            <Icon icon={faGear} />
          </ActionButton>
        </Tooltip>

        <Tooltip title={t('AI_REPORTS.ACTIONS.SEND_EMAIL')}>
          <ActionButton type="ghost" $variant="email" onClick={onSendEmail}>
            <Icon icon={faEnvelope} />
          </ActionButton>
        </Tooltip>

        {!report.recurring && (
          <Tooltip title={t('AI_REPORTS.ACTIONS.GENERATE_PDF')}>
            <ActionButton type="ghost" $variant="pdf" onClick={onGeneratePdf} disabled={generatingPdf}>
              <Icon icon={faFilePdf} />
            </ActionButton>
          </Tooltip>
        )}

        <Tooltip title={t('AI_REPORTS.ACTIONS.DELETE_REPORT')}>
          <ActionButton type="primary" danger $variant="delete" onClick={onDeleteReport} disabled={deleting}>
            <Icon icon={faTrash} />
          </ActionButton>
        </Tooltip>
      </div>

      <ReportResultModal
        visible={reportResultVisible}
        onClose={() => setReportResultVisible(false)}
        report={selectedReport}
        title={selectedTitle}
        reportId={selectedReportId || undefined}
      />

      <EditReportModal visible={editModalVisible} onClose={() => setEditModalVisible(false)} report={report} />

      <SendEmailModal visible={sendEmailVisible} onClose={() => setSendEmailVisible(false)} report={report} />

      <RecurringReportsModal
        visible={recurringReportsVisible}
        onClose={() => setRecurringReportsVisible(false)}
        report={report}
      />
    </>
  );
};

export default styled(NewTableActions)`
  display: inline-flex;
  align-items: center;
`;

const ActionButton = styled(Button)<{ $variant: 'view' | 'settings' | 'email' | 'pdf' | 'delete' }>`
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;
