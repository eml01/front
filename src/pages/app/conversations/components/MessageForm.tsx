import { usePusher } from '@/components/PusherProvider';
import { useAuthState } from '@/hooks/use-auth-state';
import colors from '@/styles/colors';
import { AudioOutlined, FileImageOutlined, PaperClipOutlined, SmileOutlined } from '@ant-design/icons';
import { Button, Form, Image, Input, Modal, Popover, Upload } from 'antd';
import EmojiPicker, { EmojiClickData } from 'emoji-picker-react';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useConversationContext } from '../ConversationContext';
import AudioRecorder from './AudioRecorder';

const MessageFormContainer = styled.div`
  padding: 20px;
`;

const InputWrapper = styled.div`
  display: flex;
  align-items: flex-end;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  padding: 3px 11px;
  transition: all 0.3s;
  background: #fff;

  &:hover {
    border-color: #bdbdbd;
  }

  &:focus-within {
    border-color: #bdbdbd;
    box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
  }

  .ant-input {
    border: none;
    box-shadow: none;
    padding: 4px 0;

    &:focus {
      box-shadow: none;
    }
  }

  .prefix-icons {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 8px 4px 0;
    align-self: flex-start;
    padding-top: 8px;

    .icon-button {
      color: rgba(0, 0, 0, 0.45);
      cursor: pointer;
      font-size: 18px;
      transition: color 0.3s;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 22px;
      line-height: 1;

      &:hover {
        color: ${colors.green};
      }

      &.disabled {
        color: rgba(0, 0, 0, 0.25);
        cursor: not-allowed;

        &:hover {
          color: rgba(0, 0, 0, 0.25);
        }
      }

      .anticon {
        display: flex;
        align-items: center;
      }
    }
  }

  .textarea-container {
    flex: 1;
    display: flex;
  }
`;

interface MessageFormProps {
  form: any;
  sending: boolean;
  uploading: boolean;
  attachments: File[];
  conversationId: string;
  onFinish: (values: { message: string }, audioBlob?: Blob) => void;
  onUpload: (file: File) => void;
  onRemoveAttachment: (idx: number) => void;
}

const MessageForm: React.FC<MessageFormProps> = ({
  form,
  sending,
  uploading,
  attachments,
  conversationId,
  onFinish,
  onUpload,
  onRemoveAttachment,
}) => {
  const { t } = useTranslation();
  const { userDetails } = useAuthState();
  const { addTypingUser, removeTypingUser } = useConversationContext();
  const pusher = usePusher();
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTypingTimeRef = useRef<number>(0);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [emojiPickerVisible, setEmojiPickerVisible] = useState(false);
  const audioBlobRef = useRef<Blob | null>(null);
  const stopRecordingRef = useRef<(() => void) | null>(null);
  const textAreaRef = useRef<any>(null);

  const handleTyping = () => {
    if (!userDetails?.id || !pusher) return;

    const now = Date.now();

    // Throttle typing events to avoid too many broadcasts
    if (now - lastTypingTimeRef.current < 1000) {
      return;
    }
    lastTypingTimeRef.current = now;

    // Add typing user locally
    addTypingUser(conversationId, userDetails.id);

    // Broadcast typing event
    const channel = pusher.channel(`presence-conversations-${conversationId}`);
    if (channel) {
      channel.trigger('client-typing.started', { userId: userDetails.id });
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set timeout to remove typing user after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      removeTypingUser(conversationId, userDetails.id);

      // Broadcast typing stopped event
      if (pusher) {
        const channel = pusher.channel(`presence-conversations-${conversationId}`);
        if (channel) {
          channel.trigger('client-typing.stopped', { userId: userDetails.id });
        }
      }
    }, 3000);
  };

  useEffect(() => {
    return () => {
      // Clean up timeout on unmount
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      // Remove typing user on unmount
      if (userDetails?.id) {
        removeTypingUser(conversationId, userDetails.id);

        // Broadcast typing stopped event
        if (pusher) {
          const channel = pusher.channel(`presence-conversations-${conversationId}`);
          if (channel) {
            channel.trigger('client-typing.stopped', { userId: userDetails.id });
          }
        }
      }
    };
  }, [conversationId, userDetails?.id]); // Removed removeTypingUser from dependencies

  const handleAudioRecorded = (blob: Blob) => {
    audioBlobRef.current = blob;
    // Keep the recorder visible in preview mode
  };

  const handleCancelRecording = () => {
    setIsRecordingAudio(false);
    audioBlobRef.current = null;
  };

  const handleStartRecording = () => {
    if (isRecordingAudio) {
      Modal.confirm({
        title: t('CONVERSATIONS.AUDIO.REPLACE_RECORDING'),
        content: t('CONVERSATIONS.AUDIO.REPLACE_RECORDING_CONFIRM'),
        okText: t('GLOBAL.CONTINUE'),
        cancelText: t('GLOBAL.CANCEL'),
        onOk: () => {
          audioBlobRef.current = null;
          setIsRecordingAudio(true);
        },
      });
    } else {
      setIsRecordingAudio(true);
    }
  };

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    const textarea = textAreaRef.current?.resizableTextArea?.textArea;
    if (!textarea) return;

    const currentMessage = form.getFieldValue('message') || '';
    const cursorPosition = textarea.selectionStart || currentMessage.length;

    // Insert emoji at cursor position
    const newMessage =
      currentMessage.substring(0, cursorPosition) + emojiData.emoji + currentMessage.substring(cursorPosition);

    // Update form value
    form.setFieldsValue({ message: newMessage });

    // Close emoji picker
    setEmojiPickerVisible(false);

    // Focus back on textarea and set cursor position after emoji
    setTimeout(() => {
      textarea.focus();
      const newCursorPosition = cursorPosition + emojiData.emoji.length;
      textarea.setSelectionRange(newCursorPosition, newCursorPosition);
    }, 0);
  };

  const handleSubmitWithAudio = async (values: { message: string }) => {
    // If still recording, stop it first and wait for blob
    if (isRecordingAudio && stopRecordingRef.current) {
      stopRecordingRef.current();
      // Wait a bit for the blob to be processed
      await new Promise((resolve) => setTimeout(resolve, 300));
    }

    // Remove typing user when submitting
    if (userDetails?.id) {
      removeTypingUser(conversationId, userDetails.id);

      // Broadcast typing stopped event
      if (pusher) {
        const channel = pusher.channel(`presence-conversations-${conversationId}`);
        if (channel) {
          channel.trigger('client-typing.stopped', { userId: userDetails.id });
        }
      }
    }

    // Pass audio blob to parent if exists
    const audioBlobToSend = audioBlobRef.current || undefined;

    // Clear audio recording state
    if (audioBlobRef.current) {
      setIsRecordingAudio(false);
      audioBlobRef.current = null;
    }

    // Call parent handler with audio blob
    await onFinish(values, audioBlobToSend);

    // Auto-focus input after sending
    setTimeout(() => {
      const textarea = textAreaRef.current?.resizableTextArea?.textArea;
      if (textarea) {
        textarea.focus();
      }
    }, 100);
  };

  return (
    <MessageFormContainer>
      {isRecordingAudio && (
        <AudioRecorder
          onRecordingComplete={handleAudioRecorded}
          onCancel={handleCancelRecording}
          onStopRecordingRef={stopRecordingRef}
        />
      )}
      {attachments.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          {attachments.map((file, idx) => {
            const isHeic =
              /image\/(heic|heif)/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
            const isImage = file.type.startsWith('image/') && !isHeic;
            const url = URL.createObjectURL(file);
            return (
              <div key={idx} style={{ position: 'relative', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
                {isImage ? (
                  <Image src={url} width={100} height={80} style={{ objectFit: 'cover' }} />
                ) : (
                  <div style={{ maxWidth: 220 }}>
                    {isHeic ? <FileImageOutlined /> : <PaperClipOutlined />}{' '}
                    <span style={{ wordBreak: 'break-all' }}>{file.name}</span>
                  </div>
                )}
                <Button
                  size="small"
                  type="text"
                  danger
                  onClick={() => onRemoveAttachment(idx)}
                  style={{ position: 'absolute', top: -8, right: -8 }}
                >
                  ✕
                </Button>
              </div>
            );
          })}
        </div>
      )}
      <Form form={form} onFinish={handleSubmitWithAudio}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <InputWrapper style={{ flex: 1 }}>
            <div className="prefix-icons">
              <Upload
                multiple
                maxCount={5}
                showUploadList={false}
                accept="image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/zip"
                beforeUpload={(file) => {
                  // Check 100MB limit
                  if (file.size > 100 * 1024 * 1024) {
                    alert(t('CONVERSATIONS.FILES.FILE_TOO_LARGE', { name: file.name }));
                    return false;
                  }
                  onUpload(file);
                  return false;
                }}
                className="icon-button"
              >
                <span
                  className={`icon-button ${uploading ? 'disabled' : ''}`}
                  title={t('CONVERSATIONS.FILES.ATTACH_FILE')}
                >
                  <PaperClipOutlined />
                </span>
              </Upload>
              <span
                className={`icon-button ${isRecordingAudio || sending ? 'disabled' : ''}`}
                onClick={isRecordingAudio || sending ? undefined : handleStartRecording}
                title={t('CONVERSATIONS.AUDIO.RECORD_VOICE_MESSAGE')}
              >
                <AudioOutlined />
              </span>
              <Popover
                content={<EmojiPicker onEmojiClick={handleEmojiClick} />}
                trigger="click"
                visible={emojiPickerVisible}
                onVisibleChange={setEmojiPickerVisible}
                placement="topLeft"
              >
                <span
                  className={`icon-button ${sending ? 'disabled' : ''}`}
                  title={t('CONVERSATIONS.MESSAGES.ADD_EMOJI')}
                >
                  <SmileOutlined />
                </span>
              </Popover>
            </div>
            <div className="textarea-container">
              <Form.Item name="message" style={{ flex: 1, marginBottom: 0 }} rules={[{ required: false }]}>
                <Input.TextArea
                  ref={textAreaRef}
                  placeholder={t('CONVERSATIONS.MESSAGES.TYPE_MESSAGE')}
                  autoComplete="off"
                  disabled={sending}
                  autoSize={{ minRows: 1, maxRows: 5 }}
                  onChange={handleTyping}
                  onPressEnter={(e) => {
                    if (e.ctrlKey || e.metaKey) {
                      e.preventDefault();
                      form.submit();
                    }
                  }}
                  bordered={false}
                />
              </Form.Item>
            </div>
          </InputWrapper>
          <Button type="primary" htmlType="submit" loading={sending} size="large">
            {t('CONVERSATIONS.MESSAGES.SEND')}
          </Button>
        </div>
      </Form>
    </MessageFormContainer>
  );
};

export default MessageForm;
