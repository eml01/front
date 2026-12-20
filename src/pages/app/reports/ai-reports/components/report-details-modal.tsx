import Icon from '@/components/icon/Icon';
import { AiReport, IAiUsage } from '@/types/ai';
import { faCopy, faEdit, faEye } from '@fortawesome/free-solid-svg-icons';
import { Button, Collapse, Descriptions, Modal, Table, Tag, Tooltip, message } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styled from 'styled-components';
import { getAiReportDetails } from '../api';
import CreateAiReportModal from './create-ai-report-modal';

const { Panel } = Collapse;

interface Props {
  visible: boolean;
  onClose: () => void;
  report: AiReport | null;
}

const ReportDetailsModal: React.FC<Props> = ({ visible, onClose, report }) => {
  const { t } = useTranslation();
  const [usageData, setUsageData] = useState<IAiUsage[]>([]);
  const [loading, setLoading] = useState(false);
  const [markdownModalVisible, setMarkdownModalVisible] = useState(false);
  const [selectedUsage, setSelectedUsage] = useState<IAiUsage | null>(null);
  const [editModalVisible, setEditModalVisible] = useState(false);

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      message.success('Copied to clipboard');
    });
  };

  const handleViewUsage = (usage: IAiUsage) => {
    setSelectedUsage(usage);
    setMarkdownModalVisible(true);
  };

  useEffect(() => {
    if (!visible || !report) return;
    setLoading(true);
    getAiReportDetails(report.id)
      .then((resp) => {
        setUsageData(Array.isArray(resp.usages) ? resp.usages : []);
      })
      .finally(() => setLoading(false));
  }, [visible, report?.id, report?.recurring]);

  const usageColumns: ColumnsType<IAiUsage> = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      className: 'small-row',
    },
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      render: (date: number | string) => new Date(date).toLocaleDateString(),
    },
    {
      title: 'Tokens used',
      dataIndex: 'tokens',
      key: 'tokens',
    },
    {
      title: 'Generation time (s)',
      dataIndex: 'process_time',
      key: 'process_time',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record: IAiUsage) => (
        <Button type="ghost" onClick={() => handleViewUsage(record)}>
          <Icon icon={faEye} />
        </Button>
      ),
    },
  ];

  if (!report) return null;

  const handleEditSuccess = () => {
    setEditModalVisible(false);
  };

  const data = usageData && usageData[0] && usageData[0].data ? JSON.parse(usageData[0].data) : null;

  return (
    <>
      <DetailsModal
        title={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 40 }}>
            <span>{report.title}</span>
            <Button
              type="text"
              icon={<Icon icon={faEdit} />}
              onClick={() => setEditModalVisible(true)}
              style={{ marginLeft: 16 }}
            >
              Edit
            </Button>
          </div>
        }
        visible={visible}
        onCancel={onClose}
        footer={null}
        width={1000}
        className="report-details-modal"
      >
        <ModalContent>
          <Descriptions column={1} bordered>
            <Descriptions.Item label="Recurring">
              {report.recurring ? <Tag color="green">Yes</Tag> : <Tag color="red">No</Tag>}
            </Descriptions.Item>

            {report.recurring && (
              <Descriptions.Item label="Recurring Period">
                Every {report.recurring_count} {report.recurring_period}
                {report.recurring_end && (
                  <div style={{ marginTop: 4, fontSize: '12px', color: '#666' }}>
                    Ends: {new Date(report.recurring_end).toLocaleDateString()}
                  </div>
                )}
              </Descriptions.Item>
            )}

            <Descriptions.Item label="Recipients">
              {report.recipients && report.recipients.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {report.recipients.map((recipient, index) => (
                    <Tag key={index}>{recipient}</Tag>
                  ))}
                </div>
              ) : (
                <span>This report has no recipients</span>
              )}
            </Descriptions.Item>

            <Descriptions.Item label="Prompt">
              <Collapse bordered={false}>
                <Panel header="View Prompt" key="1">
                  <PromptContainer>
                    <pre>{report.prompt}</pre>
                  </PromptContainer>
                </Panel>
              </Collapse>
            </Descriptions.Item>
            {data && data.generation_metadata && !report.recurring && (
              <>
                <Descriptions.Item label="Tokens used">
                  <span>{data.generation_metadata.tokens.total}</span>
                </Descriptions.Item>
                <Descriptions.Item label="Generation time">
                  <span>{data.generation_metadata.execution_time_seconds}s</span>
                </Descriptions.Item>
              </>
            )}
          </Descriptions>

          {data && !report.recurring && (
            <DataSection>
              <h4>Result</h4>
              <DataContainer>
                <Tooltip title="Copy to clipboard" placement="left">
                  <CopyIconContainer onClick={() => handleCopyToClipboard(usageData[0].data || '')}>
                    <Icon icon={faCopy} />
                  </CopyIconContainer>
                </Tooltip>
                <MarkdownContent>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {data.response.report || 'No content available'}
                  </ReactMarkdown>
                </MarkdownContent>
              </DataContainer>
            </DataSection>
          )}

          {report.recurring && (
            <UsageSection>
              <h4>Generated reports</h4>
              <Table dataSource={usageData} columns={usageColumns} rowKey="id" loading={loading} pagination={false} />
            </UsageSection>
          )}
        </ModalContent>
      </DetailsModal>

      {data && (
        <ContentModal
          title={data.response.title || 'Report content'}
          visible={markdownModalVisible}
          onCancel={() => setMarkdownModalVisible(false)}
          footer={null}
          width={800}
        >
          {selectedUsage && (
            <ContentDataContainer>
              <Tooltip title="Copy to clipboard" placement="left">
                <CopyIconContainer onClick={() => handleCopyToClipboard(data.response.report || '')}>
                  <Icon icon={faCopy} />
                </CopyIconContainer>
              </Tooltip>
              <MarkdownContent>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {data.response.report || 'No content available'}
                </ReactMarkdown>
              </MarkdownContent>
            </ContentDataContainer>
          )}
        </ContentModal>
      )}

      <CreateAiReportModal visible={editModalVisible} onClose={handleEditSuccess} report={report} />
    </>
  );
};

export default ReportDetailsModal;

const DetailsModal = styled(Modal)`
  &.ant-modal {
    width: 1000px !important;
    max-width: 1000px !important;
  }
  .ant-modal-content {
    overflow-x: hidden;
  }
`;

const ContentModal = styled(Modal)`
  &.ant-modal {
    width: 800px !important;
    max-width: 800px !important;
  }
  .ant-modal-content {
    overflow-x: hidden;
  }
`;

const ModalContent = styled.div`
  .ant-descriptions-item-label {
    font-weight: 600;
  }

  /* Keep collapse animations snappy */
  .ant-collapse-content {
    transition: height 0.15s ease-in-out, opacity 0.15s ease-in-out !important;
  }

  /* Ensure collapse does not widen layout */
  .ant-collapse,
  .ant-collapse-item,
  .ant-collapse-content,
  .ant-collapse-content > .ant-collapse-content-box {
    width: 100%;
    overflow-x: hidden;
  }

  /* Ensure descriptions content wraps and never widens */
  .ant-descriptions,
  .ant-descriptions-view {
    width: 100%;
  }
  .ant-descriptions-item-content {
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  /* Flex layout for descriptions: label 1/3, content 2/3 */
  .ant-descriptions-view {
    display: block;
  }
  .ant-descriptions-row {
    display: flex;
    flex-wrap: wrap;
  }
  .ant-descriptions-item {
    display: flex;
    width: 100%;
    align-items: flex-start;
  }
  .ant-descriptions-item-label {
    flex: 0 0 33.3333%;
    max-width: 33.3333%;
    padding-right: 12px;
    box-sizing: border-box;
  }
  .ant-descriptions-item-content {
    flex: 0 0 66.6667%;
    max-width: 66.6667%;
    box-sizing: border-box;
    overflow-x: hidden;
  }
`;

const PromptContainer = styled.div`
  background: #f5f5f5;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #d9d9d9;
  max-width: 100%;
  max-height: 260px;
  overflow: auto;

  pre {
    white-space: pre-wrap;
    margin: 0;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
`;

const DataSection = styled.div`
  margin-top: 24px;

  h4 {
    margin-bottom: 12px;
    font-weight: 600;
  }
`;

const DataContainer = styled.div`
  background: #f5f5f5;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #d9d9d9;
  position: relative;

  pre {
    padding-right: 28px; /* leave room for the copy icon */
  }
`;

const UsageSection = styled.div`
  margin-top: 24px;

  h4 {
    margin-bottom: 12px;
    font-weight: 600;
  }

  /* Prevent table from forcing horizontal growth */
  .ant-table {
    table-layout: fixed;
  }
  .ant-table-container {
    overflow-x: hidden;
  }
`;

const CopyIconContainer = styled.div`
  position: absolute;
  top: 8px;
  right: 8px;
  color: #555;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 4px;
  transition: background 0.15s ease;

  &:hover {
    background: rgba(0, 0, 0, 0.06);
  }
`;

const ContentDataContainer = styled.div`
  position: relative;
  background: #f5f5f5;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #d9d9d9;

  pre {
    white-space: pre-wrap;
    margin: 0;
    padding-right: 28px; /* leave room for the copy icon */
  }
`;

const MarkdownContent = styled.div`
  padding-right: 28px; /* leave room for the copy icon */
  line-height: 1.6;

  /* Headings */
  h1,
  h2,
  h3,
  h4,
  h5,
  h6 {
    margin-top: 1.5em;
    margin-bottom: 0.5em;
    font-weight: 600;
    line-height: 1.25;
  }

  h1 {
    font-size: 2em;
    border-bottom: 1px solid #d9d9d9;
    padding-bottom: 0.3em;
  }

  h2 {
    font-size: 1.5em;
    border-bottom: 1px solid #d9d9d9;
    padding-bottom: 0.3em;
  }

  h3 {
    font-size: 1.25em;
  }

  h4 {
    font-size: 1em;
  }

  h5 {
    font-size: 0.875em;
  }

  h6 {
    font-size: 0.85em;
    color: #6a737d;
  }

  /* Paragraphs and text */
  p {
    margin-top: 0;
    margin-bottom: 1em;
  }

  /* Lists */
  ul,
  ol {
    padding-left: 2em;
    margin-top: 0;
    margin-bottom: 1em;
  }

  li {
    margin-bottom: 0.25em;
  }

  /* Code blocks */
  pre {
    background: #2d2d2d;
    color: #f8f8f2;
    padding: 16px;
    border-radius: 6px;
    overflow-x: auto;
    margin: 1em 0;
  }

  code {
    background: #f6f8fa;
    padding: 0.2em 0.4em;
    border-radius: 3px;
    font-size: 85%;
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  }

  pre code {
    background: transparent;
    padding: 0;
    font-size: 100%;
    color: inherit;
  }

  /* Tables */
  table {
    border-collapse: collapse;
    width: 100%;
    margin: 1em 0;
    overflow: auto;
  }

  th,
  td {
    padding: 6px 13px;
    border: 1px solid #d9d9d9;
  }

  th {
    font-weight: 600;
    background: #f6f8fa;
  }

  tr:nth-child(even) {
    background: #f6f8fa;
  }

  /* Blockquotes */
  blockquote {
    padding: 0 1em;
    color: #6a737d;
    border-left: 0.25em solid #dfe2e5;
    margin: 0 0 1em 0;
  }

  /* Links */
  a {
    color: #0366d6;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  /* Horizontal rules */
  hr {
    height: 0.25em;
    padding: 0;
    margin: 24px 0;
    background-color: #e1e4e8;
    border: 0;
  }

  /* Images */
  img {
    max-width: 100%;
    box-sizing: border-box;
  }

  /* Strikethrough (GFM) */
  del {
    text-decoration: line-through;
  }
`;
