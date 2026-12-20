import Icon from '@/components/icon/Icon';
import { faCopy, faFilePdf } from '@fortawesome/free-solid-svg-icons';
import { Button, Modal, Tooltip, message } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styled from 'styled-components';

interface Props {
  visible: boolean;
  onClose: () => void;
  report: string | null;
  title: string;
  reportId?: string;
}

const ReportResultModal: React.FC<Props> = ({ visible, onClose, report, title, reportId }) => {
  const { t } = useTranslation();
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const handleCopyToClipboard = () => {
    if (report) {
      navigator.clipboard.writeText(report).then(() => {
        message.success(t('AI_REPORTS.MESSAGES.COPIED_CLIPBOARD'));
      });
    }
  };

  const handleGeneratePdf = async () => {
    if (!reportId) {
      message.error(t('AI_REPORTS.MESSAGES.REPORT_ID_NOT_AVAILABLE'));
      return;
    }

    setGeneratingPdf(true);
    try {
      const { getAiReportDetails } = await import('../api');
      const details = await getAiReportDetails(reportId);

      if (details.usages && details.usages.length > 0 && details.usages[0].pdf_url) {
        window.open(details.usages[0].pdf_url, '_blank');
      }
    } catch (error: any) {
      message.error(error?.message || t('AI_REPORTS.MESSAGES.FAILED_PDF'));
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <StyledModal title={title} visible={visible} onCancel={onClose} footer={null} width={900} centered>
      <ContentContainer>
        <ActionIcons>
          <Tooltip title={t('AI_REPORTS.ACTIONS.COPY_CLIPBOARD')}>
            <Button type="ghost" onClick={handleCopyToClipboard}>
              <CopyIcon icon={faCopy} />
            </Button>
          </Tooltip>
          {reportId && (
            <Tooltip title={t('AI_REPORTS.ACTIONS.GENERATE_PDF')}>
              <Button type="ghost" onClick={handleGeneratePdf} disabled={generatingPdf}>
                <PdfIcon icon={faFilePdf} />
              </Button>
            </Tooltip>
          )}
        </ActionIcons>
        <MarkdownContent>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{report || t('AI_REPORTS.MESSAGES.NO_CONTENT')}</ReactMarkdown>
        </MarkdownContent>
      </ContentContainer>
    </StyledModal>
  );
};

export default ReportResultModal;

const StyledModal = styled(Modal)`
  .ant-modal {
    height: calc(100vh - 50px);
    top: 25px;
    padding-bottom: 0;
  }

  .ant-modal-content {
    height: calc(100vh - 50px);
    display: flex;
    flex-direction: column;
  }

  .ant-modal-body {
    flex: 1;
    overflow-y: auto;
  }
`;

const ContentContainer = styled.div`
  position: relative;
  h3 {
    margin-top: 0 !important;
  }
`;

const ActionIcons = styled.div`
  position: absolute;
  top: -8px;
  right: -8px;
  display: flex;
  gap: 8px;
  z-index: 10;
`;

const CopyIcon = styled(Icon)`
  color: #52c41a !important;
`;

const PdfIcon = styled(Icon)`
  color: #ff4d4f !important;
`;

const MarkdownContent = styled.div`
  padding-right: 48px;
  line-height: 1.7;
  color: #374151;
  font-size: 15px;

  /* Headings */
  h1,
  h2,
  h3,
  h4,
  h5,
  h6 {
    margin-bottom: 0.5em;
    font-weight: 700;
    line-height: 1.3;
    color: #1f2937;
  }

  h1 {
    font-size: 2em;
    background: linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    border-bottom: 2px solid #e5e7eb;
    padding-bottom: 0.3em;
  }

  h2 {
    font-size: 1.5em;
    background: linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    border-bottom: 1px solid #e5e7eb;
    padding-bottom: 0.3em;
  }

  h3 {
    font-size: 1.25em;
    color: #4b5563;
  }

  h4 {
    font-size: 1.1em;
    color: #6b7280;
  }

  h5 {
    font-size: 1em;
    color: #6b7280;
  }

  h6 {
    font-size: 0.875em;
    color: #9ca3af;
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
    margin-bottom: 0.5em;
  }

  ul li::marker {
    color: #6a82fb;
  }

  ol li::marker {
    color: #6a82fb;
    font-weight: 600;
  }

  /* Code blocks */
  pre {
    background: #2d2d2d;
    color: #f9fafb;
    padding: 16px;
    border-radius: 6px;
    overflow-x: auto;
    margin: 1.5em 0;
  }

  code {
    background: #f6f8fa;
    color: #be185d;
    padding: 0.2em 0.4em;
    border-radius: 3px;
    font-size: 85%;
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  }

  pre code {
    background: transparent;
    padding: 0;
    font-size: 100%;
    color: #f9fafb;
  }

  /* Tables */
  table {
    border-collapse: collapse;
    width: 100%;
    margin: 1.5em 0;
  }

  th,
  td {
    padding: 8px 12px;
    border: 1px solid #d9d9d9;
    text-align: left;
  }

  th {
    font-weight: 600;
    background: #fafafa;
  }

  tbody tr:nth-child(even) {
    background: #fafafa;
  }

  /* Blockquotes */
  blockquote {
    padding: 0 1em;
    margin: 1em 0;
    color: #6a737d;
    border-left: 0.25em solid #dfe2e5;
  }

  /* Links */
  a {
    color: #6a82fb;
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
    height: auto;
    margin: 1em 0;
  }

  /* Strikethrough (GFM) */
  del {
    text-decoration: line-through;
  }
`;
