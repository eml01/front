import apiV3 from '@/api/v3';
import { useAppState } from '@/hooks/use-app-state';
import colors from '@/styles/colors';
import { ConversationMember, ConversationMessage, ConversationMessageAttachment } from '@/types/conversations';
import { convertUtcToTimezoneDateAndTime } from '@/utils';
import { linkifyText } from '@/utils/messageParser';
import { Avatar, Button, Dropdown, List, Menu, Modal, Spin } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import AudioPlayer from './AudioPlayer';

interface MessageRead {
  id: string;
  conversation_member_id: string;
  read_at: string;
  member: {
    id: string;
    main_id: string;
    first_name: string;
    last_name: string;
    full_name: string;
    email: string;
    initials: string;
    avatar: string | null;
  } | null;
}

interface MessageItemProps {
  conversationId: string;
  message: ConversationMessage;
  member: ConversationMember | undefined;
  isOwn: boolean;
  onDeleteMessage: (messageId: string) => void;
  showHeader?: boolean; // show avatar and name (first message of a sender block)
}

const MessageItem: React.FC<MessageItemProps> = ({
  conversationId,
  message,
  member,
  isOwn,
  onDeleteMessage,
  showHeader = true,
}) => {
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();
  const [readsModalVisible, setReadsModalVisible] = useState(false);
  const [reads, setReads] = useState<MessageRead[]>([]);
  const [loadingReads, setLoadingReads] = useState(false);

  const getMessageMenu = () => (
    <Menu>
      <Menu.Item key="seen-by" onClick={handleShowReads}>
        {t('CONVERSATIONS.MESSAGES.SEEN_BY')}
      </Menu.Item>
      <Menu.Item key="delete" danger onClick={() => onDeleteMessage(message.id)}>
        {t('CONVERSATIONS.MESSAGES.DELETE_MESSAGE')}
      </Menu.Item>
    </Menu>
  );

  const handleShowReads = async () => {
    setReadsModalVisible(true);
    setLoadingReads(true);
    try {
      const { response } = await apiV3<MessageRead[]>(
        `v3/conversations/${conversationId}/messages/${message.id}/reads`,
      );
      setReads(response || []);
    } catch (error) {
      console.error('Failed to fetch message reads:', error);
      setReads([]);
    } finally {
      setLoadingReads(false);
    }
  };

  const handleAttachmentClick = (attachment: ConversationMessageAttachment) => {
    // Don't open audio files in new tab - they play inline
    if (!attachment.mime_type?.startsWith('video/')) {
      window.open(attachment.path, '_blank');
    }
  };

  // Render message content with clickable links
  const renderMessageContent = (content: string) => {
    const linkified = linkifyText(content);
    return <span dangerouslySetInnerHTML={{ __html: linkified }} />;
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isOwn ? 'flex-end' : 'flex-start',
        marginBottom: 5,
        gap: 2,
        marginTop: showHeader ? 20 : 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: isOwn ? 'row-reverse' : 'row',
          alignItems: 'flex-end',
          gap: 8,
          maxWidth: '80%',
        }}
      >
        {showHeader && (
          <Avatar
            size={28}
            src={member?.avatar || undefined}
            style={{
              background: '#d9d9d9',
              fontSize: 12,
              flexShrink: 0,
            }}
          >
            {member?.initials}
          </Avatar>
        )}
        <div
          style={{
            background: isOwn ? colors.greenLight : '#efefef',
            color: '#222',
            borderRadius: 12,
            padding: '8px 12px',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
            wordBreak: 'break-word',
            fontSize: 14,
            flex: 1,
            marginLeft: !isOwn && !showHeader ? 40 : 0,
            marginRight: isOwn && !showHeader ? 40 : 0,
          }}
        >
          {showHeader && (
            <div style={{ fontWeight: 'bold', fontSize: 12, color: '#555' }}>
              {isOwn
                ? t('CONVERSATIONS.MESSAGES.YOU')
                : member?.full_name?.trim()
                ? member.full_name
                : member?.email || t('CONVERSATIONS.LIST.UNKNOWN')}
            </div>
          )}
          <div>
            {message.deleted ? (
              <span style={{ fontStyle: 'italic', fontSize: 12, color: '#888' }}>
                {t('CONVERSATIONS.MESSAGES.MESSAGE_DELETED')}
              </span>
            ) : (
              <>
                {/* Render attachments if present */}
                {message.attachments && message.attachments.length > 0 && (
                  <div style={{ marginBottom: message.content ? 8 : 0 }}>
                    {message.attachments.map((attachment: any, index: number) => {
                      const isImage = attachment.mime_type?.startsWith('image/');
                      const isAudio = attachment.mime_type?.startsWith('audio/');
                      return (
                        <div key={index} style={{ marginBottom: 4 }}>
                          {isImage ? (
                            <img
                              src={attachment.path}
                              alt={attachment.original_name}
                              onClick={() => handleAttachmentClick(attachment)}
                              style={{
                                maxWidth: '100%',
                                maxHeight: 300,
                                borderRadius: 8,
                                display: 'block',
                                cursor: 'pointer',
                              }}
                              title="Click to download"
                            />
                          ) : isAudio ? (
                            <AudioPlayer src={attachment.path} fileName={attachment.original_name} />
                          ) : (
                            <div
                              onClick={() => handleAttachmentClick(attachment)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                padding: 8,
                                background: 'rgba(0,0,0,0.05)',
                                borderRadius: 6,
                                cursor: 'pointer',
                              }}
                              title="Click to download"
                            >
                              <i className="icon-document" style={{ fontSize: 20 }} />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div
                                  style={{
                                    fontSize: 13,
                                    fontWeight: 500,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {attachment.original_name}
                                </div>
                                <div style={{ fontSize: 11, color: '#888' }}>
                                  {(attachment.size / 1024).toFixed(2)} KB
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                {/* Render text content if present */}
                {message.content && renderMessageContent(message.content)}
              </>
            )}{' '}
            <span style={{ fontSize: 10, color: '#888' }}>
              {convertUtcToTimezoneDateAndTime(message.created_at, activeDepartment, 'HH:mm')}
            </span>
          </div>
        </div>
        {isOwn && !message.deleted && (
          <Dropdown overlay={getMessageMenu()} trigger={['click']}>
            <Button
              type="text"
              icon={<i className="icon-ellipsis" />}
              size="small"
              style={{
                color: '#666',
                opacity: 0.7,
                transition: 'opacity 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '1';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '0.7';
              }}
            />
          </Dropdown>
        )}
      </div>
      <Modal
        title={t('CONVERSATIONS.MESSAGES.SEEN_BY')}
        visible={readsModalVisible}
        onCancel={() => setReadsModalVisible(false)}
        footer={null}
        width={400}
      >
        {loadingReads ? (
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <Spin />
          </div>
        ) : reads.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
            {t('CONVERSATIONS.MESSAGES.NO_READS')}
          </div>
        ) : (
          <List
            dataSource={reads}
            renderItem={(read) => (
              <List.Item>
                <List.Item.Meta
                  avatar={
                    <Avatar src={read.member?.avatar || undefined} style={{ background: '#d9d9d9' }}>
                      {read.member?.initials}
                    </Avatar>
                  }
                  title={read.member?.full_name || read.member?.email || t('CONVERSATIONS.LIST.UNKNOWN')}
                  description={convertUtcToTimezoneDateAndTime(read.read_at, activeDepartment, 'DD/MM/YYYY HH:mm')}
                />
              </List.Item>
            )}
          />
        )}
      </Modal>
    </div>
  );
};

export default MessageItem;
