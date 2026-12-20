import Icon from '@/components/icon/Icon';
import { client } from '@/ReactQueryProvider';
import { AiReport } from '@/types/ai';
import { faGear, faMagnifyingGlass, faTerminal, faTrash } from '@fortawesome/free-solid-svg-icons';
import { Button, Modal, message } from 'antd';
import React, { useState } from 'react';
import styled from 'styled-components';
import { deleteAiReport } from '../api';
import PromptModal from './prompt-modal';
import ReportDetailsModal from './report-details-modal';

interface Props {
  className?: string;
  report: AiReport;
}

const TableActions: React.FC<Props> = ({ className, report }) => {
  const [reportDetailsVisible, setReportDetailsVisible] = useState(false);
  const [promptModalVisible, setPromptModalVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const onViewAiReport = () => {
    setReportDetailsVisible(true);
  };

  const onViewPrompt = () => {
    setPromptModalVisible(true);
  };

  const onWantToDeleteAiReport = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: 'Delete Ops Copilot Report',
      content: `Are you sure you want to delete "${report.title}"? This action cannot be undone.`,
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        setDeleting(true);
        try {
          await deleteAiReport(report.id);
          message.success('Ops Copilot report deleted successfully');
          client.invalidateQueries({ queryKey: ['get-ai-reports'] });
        } catch (error: any) {
          message.error(error?.message || 'Failed to delete Ops Copilot report');
        } finally {
          setDeleting(false);
        }
      },
    });
  };

  return (
    <>
      <div className={className}>
        {report.pending ? (
          <div>
            <Icon icon={faGear} spin />
            <span style={{ marginLeft: 5 }}>Generating...</span>
          </div>
        ) : (
          <>
            <Button type="ghost" className="action" onClick={onViewAiReport}>
              <Icon icon={faMagnifyingGlass} />
            </Button>
            <Button type="ghost" className="action" onClick={onViewPrompt}>
              <Icon icon={faTerminal} />
            </Button>
            <Button type="primary" danger className="action" onClick={onWantToDeleteAiReport} loading={deleting}>
              <Icon icon={faTrash} />
            </Button>
          </>
        )}
      </div>

      <ReportDetailsModal
        visible={reportDetailsVisible}
        onClose={() => setReportDetailsVisible(false)}
        report={report}
      />

      <PromptModal visible={promptModalVisible} onClose={() => setPromptModalVisible(false)} report={report} />
    </>
  );
};

export default styled(TableActions)`
  display: flex;
  align-items: center;
  gap: 5px;
`;
