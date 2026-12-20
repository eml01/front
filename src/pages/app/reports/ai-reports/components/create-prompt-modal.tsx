import Icon from '@/components/icon/Icon';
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
import { AppEvents } from '@/events';
import { on } from '@/events/bus';
import { useAppState } from '@/hooks/use-app-state';
import { client } from '@/ReactQueryProvider';
import { CloseOutlined } from '@ant-design/icons';
import { faMicrophone, faStop } from '@fortawesome/free-solid-svg-icons';
import { Form, message } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { createAiReportWithPromptOnly } from '../api';
import ReportResultModal from './report-result-modal';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const CreatePromptModal: React.FC<Props> = ({ visible, onClose }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [promptValue, setPromptValue] = useState('');
  const [reportResultVisible, setReportResultVisible] = useState(false);
  const [generatedReport, setGeneratedReport] = useState<any>(null);
  const [reportTitle, setReportTitle] = useState('');
  const [waitingForReport, setWaitingForReport] = useState(false);
  const [currentReportId, setCurrentReportId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const { activeDepartment } = useAppState();
  const recognitionRef = useRef<any>(null);
  const baseTranscriptRef = useRef<string>('');

  useEffect(() => {
    if (!visible) {
      form.resetFields();
      setPromptValue('');
      setLoading(false);
      setWaitingForReport(false);
      setCurrentReportId(null);
      baseTranscriptRef.current = '';
      stopRecording();
    }
  }, [visible, form]);

  useEffect(() => {
    if (!activeDepartment) return;
    // Initialize Speech Recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition && !recognitionRef.current) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;

      let finalTranscriptAccumulator = '';

      recognition.onstart = () => {
        console.log('Speech recognition started');
        finalTranscriptAccumulator = '';
      };

      recognition.onresult = (event: any) => {
        console.log(event);
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscriptAccumulator += transcript + ' ';
          } else {
            interimTranscript += transcript;
          }
        }

        // Combine base transcript with final accumulated results and interim results
        const newValue = baseTranscriptRef.current + finalTranscriptAccumulator + interimTranscript;
        setPromptValue(newValue);
        form.setFieldsValue({ prompt: newValue });
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsRecording(false);
        if (event.error === 'not-allowed') {
          message.error(t('AI_REPORTS.MESSAGES.MICROPHONE_DENIED') || 'Microphone access denied');
        } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
          message.error(t('AI_REPORTS.MESSAGES.SPEECH_ERROR') || 'Speech recognition error');
        }
      };

      recognition.onend = () => {
        console.log('Speech recognition ended');
        // Update the base transcript with all accumulated final results
        if (finalTranscriptAccumulator) {
          baseTranscriptRef.current += finalTranscriptAccumulator;
          finalTranscriptAccumulator = '';
        }
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (error) {
          // Ignore errors on cleanup
        }
      }
    };
  }, [form, t, activeDepartment]);

  useEffect(() => {
    if (!waitingForReport || !currentReportId) return;

    const unsubscribe = on({
      [AppEvents.Department['ai-auto-report-success']]: ({ reportId, data }) => {
        if (reportId === currentReportId) {
          setWaitingForReport(false);
          setLoading(false);

          // Extract report content and title from the event data
          if (data && data.response) {
            setGeneratedReport(data.response.report);
            setReportTitle(data.response.title || 'Ops Copilot');
            setReportResultVisible(true);
            onClose();
          } else {
            message.success('Ops Copilot report generated successfully');
            client.invalidateQueries({ queryKey: ['get-ai-reports'] });
            onClose();
          }
        }
      },
      [AppEvents.Department['ai-auto-report-failed']]: ({ reportId }) => {
        if (reportId === currentReportId) {
          setWaitingForReport(false);
          setLoading(false);
          message.error('Failed to generate Ops Copilot report');
        }
      },
    });

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [waitingForReport, currentReportId, onClose]);

  const startRecording = () => {
    if (!recognitionRef.current) {
      message.warning(
        t('AI_REPORTS.MESSAGES.SPEECH_NOT_SUPPORTED') || 'Speech recognition is not supported in your browser',
      );
      return;
    }

    try {
      // Store the current prompt value as the base transcript
      baseTranscriptRef.current = promptValue;
      recognitionRef.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current && isRecording) {
      try {
        recognitionRef.current.stop();
        setIsRecording(false);
      } catch (error) {
        console.error('Error stopping recording:', error);
      }
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleSend = async (values: { prompt: string }) => {
    setLoading(true);
    setWaitingForReport(true);
    stopRecording();

    try {
      const response = await createAiReportWithPromptOnly(values.prompt);
      setCurrentReportId(response.id);
      // Keep modal open and show "Thinking..." state
      message.info(t('AI_REPORTS.MESSAGES.GENERATING'));
    } catch (error: any) {
      setLoading(false);
      setWaitingForReport(false);
      message.error(error?.message || t('AI_REPORTS.MESSAGES.FAILED_CREATE'));
    }
  };

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setPromptValue(newValue);
    form.setFieldsValue({ prompt: newValue });
    // Update base transcript to reflect manual changes
    if (!isRecording) {
      baseTranscriptRef.current = newValue;
    }
  };

  const handleClose = () => {
    if (waitingForReport) {
      // User closed while waiting, invalidate queries to show in table
      client.invalidateQueries({ queryKey: ['get-ai-reports'] });
    }
    onClose();
  };

  const handleReportResultClose = () => {
    setReportResultVisible(false);
    client.invalidateQueries({ queryKey: ['get-ai-reports'] });
    onClose();
  };

  return (
    <>
      <StyledModal visible={visible} onCancel={handleClose} footer={null} width="100vw" centered closable={false}>
        <CloseButtonContainer>
          <CloseButton onClick={handleClose} icon={<CloseOutlined />} />
        </CloseButtonContainer>
        <ModalBody>
          <PromptContainer>
            <GradientTitle>{t('AI_REPORTS.ASK_COPILOT')}</GradientTitle>
            <GradientSubtitle>
              {waitingForReport
                ? t('AI_REPORTS.PROMPT_MODAL.SUBTITLE_THINKING')
                : t('AI_REPORTS.PROMPT_MODAL.SUBTITLE_DEFAULT')}
            </GradientSubtitle>
            <Form form={form} onFinish={handleSend} style={{ width: '100%' }}>
              <Form.Item
                name="prompt"
                rules={[{ required: true, message: t('AI_REPORTS.CREATE_MODAL.PROMPT_REQUIRED') }]}
                style={{ marginBottom: 0 }}
              >
                <StyledInputGroup>
                  <ModernTextArea
                    rows={10}
                    placeholder={t('AI_REPORTS.PROMPT_MODAL.PLACEHOLDER')}
                    maxLength={1000}
                    value={promptValue}
                    onChange={handlePromptChange}
                    disabled={loading}
                  />
                  <ButtonContainer>
                    <div
                      style={{
                        flex: 1,
                        justifyContent: 'flex-start',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <MicrophoneButton
                        type="button"
                        onClick={toggleRecording}
                        disabled={loading}
                        $isRecording={isRecording}
                      >
                        <Icon icon={isRecording ? faStop : faMicrophone} />
                      </MicrophoneButton>
                      {loading && (
                        <ThinkingIndicator>
                          <Spinner />
                          <span>{t('AI_REPORTS.PROMPT_MODAL.THINKING')}</span>
                        </ThinkingIndicator>
                      )}
                      {isRecording && (
                        <RecordingIndicator>
                          <RecordingDot />
                          <span>{t('AI_REPORTS.PROMPT_MODAL.RECORDING') || 'Recording...'}</span>
                        </RecordingIndicator>
                      )}
                    </div>
                    <SendButtonContainer>
                      <SendButton
                        type="primary"
                        htmlType="submit"
                        loading={loading}
                        disabled={loading || !promptValue.trim()}
                      >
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

      <ReportResultModal
        visible={reportResultVisible}
        onClose={handleReportResultClose}
        report={generatedReport}
        title={reportTitle}
        reportId={currentReportId || undefined}
      />
    </>
  );
};

export default CreatePromptModal;

const GradientTitle = styled(Title)`
  background: linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  font-size: 20px;
`;

const GradientSubtitle = styled(Subtitle)``;

const ModernTextArea = styled(StyledTextArea)``;

const ThinkingIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
  font-weight: 500;

  span {
    background: linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
`;

const Spinner = styled.div`
  width: 20px;
  height: 20px;
  border: 2px solid #f0f0f0;
  border-top-color: #6a82fb;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;

const MicrophoneButton = styled.button<{ $isRecording: boolean }>`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: none;
  background: ${(props) =>
    props.$isRecording
      ? 'linear-gradient(135deg, #fc5c7d 0%, #ff6b6b 100%)'
      : 'linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%)'};
  color: white;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

  &:hover:not(:disabled) {
    transform: scale(1.05);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }

  &:active:not(:disabled) {
    transform: scale(0.95);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  ${(props) =>
    props.$isRecording &&
    `
    animation: pulse 1.5s ease-in-out infinite;
  `}

  @keyframes pulse {
    0%,
    100% {
      box-shadow: 0 2px 8px rgba(252, 92, 125, 0.3);
    }
    50% {
      box-shadow: 0 2px 20px rgba(252, 92, 125, 0.6);
    }
  }
`;

const RecordingIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #fc5c7d;
`;

const RecordingDot = styled.div`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #fc5c7d;
  animation: blink 1s ease-in-out infinite;

  @keyframes blink {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.3;
    }
  }
`;
