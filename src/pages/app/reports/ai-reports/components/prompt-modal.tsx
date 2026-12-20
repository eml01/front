import {
  ButtonContainer,
  CloseButton,
  CloseButtonContainer,
  ModalBody,
  PromptContainer,
  SendButton,
  SendButtonContainer,
  StyledInputGroup,
  StyledModal,
  StyledTextArea,
  Subtitle,
  Title,
} from '@/components/prompt-modal/styles';
import { client } from '@/ReactQueryProvider';
import { AiReport } from '@/types/ai';
import { handleError } from '@/utils';
import { CloseOutlined } from '@ant-design/icons';
import { Form, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { updateAiReportPrompt } from '../api';

interface Props {
  visible: boolean;
  onClose: () => void;
  report: AiReport | null;
}

const PromptModal: React.FC<Props> = ({ visible, onClose, report }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [promptValue, setPromptValue] = useState('');

  useEffect(() => {
    if (visible && report) {
      form.setFieldsValue({ prompt: report.prompt });
      setPromptValue(report.prompt);
    } else if (!visible) {
      form.resetFields();
      setPromptValue('');
    }
  }, [visible, report, form]);

  const handleSave = async (values: { prompt: string }) => {
    if (!report) return;

    setLoading(true);
    try {
      await updateAiReportPrompt(report.id, values.prompt);
      message.success('Prompt updated successfully');
      client.invalidateQueries({ queryKey: ['get-ai-reports'] });
      onClose();
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPromptValue(e.target.value);
    form.setFieldsValue({ prompt: e.target.value });
  };

  if (!report) return null;

  return (
    <StyledModal visible={visible} onCancel={onClose} footer={null} width="100vw" centered closable={false}>
      <CloseButtonContainer>
        <CloseButton onClick={onClose} icon={<CloseOutlined />} />
      </CloseButtonContainer>
      <ModalBody>
        <PromptContainer>
          <Title>Edit Ops Copilot Prompt</Title>
          <Subtitle>Modify the prompt for: {report.title}</Subtitle>
          <Form form={form} onFinish={handleSave} style={{ width: '100%' }}>
            <Form.Item name="prompt" style={{ marginBottom: 0 }}>
              <StyledInputGroup>
                <StyledTextArea
                  rows={6}
                  placeholder="Enter your Ops Copilot prompt..."
                  maxLength={1000}
                  value={promptValue}
                  onChange={handlePromptChange}
                />
                <ButtonContainer>
                  <div style={{ flex: 1, justifyContent: 'flex-start', display: 'flex' }}>
                    {/* Empty div for spacing */}
                  </div>
                  <SendButtonContainer>
                    <SendButton htmlType="submit" loading={loading}>
                      <i className="icon-up-big" style={{ color: '#fff' }} />
                    </SendButton>
                  </SendButtonContainer>
                </ButtonContainer>
              </StyledInputGroup>
            </Form.Item>
          </Form>
        </PromptContainer>
      </ModalBody>
    </StyledModal>
  );
};

export default PromptModal;
