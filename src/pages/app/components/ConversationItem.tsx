import apiV3 from '@/api/v3';
import { useAppState } from '@/hooks/use-app-state';
import { useAuthState } from '@/hooks/use-auth-state';
import colors from '@/styles/colors';
import { Conversation } from '@/types/conversations';
import { convertUtcToTimezoneDateAndTime, handleError } from '@/utils';
import { Avatar, Dropdown, Input, Menu, message, Modal } from 'antd';
import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  conversation: Conversation;
  onConversationUpdate?: () => void;
  onConversationDeleted?: (conversationId: string) => void;
}

const ConversationItem: React.FC<Props> = ({
  className,
  conversation,
  onConversationUpdate,
  onConversationDeleted,
}) => {
  const { t } = useTranslation();
  const { activeDepartment, activeDepartmentId, departments } = useAppState();
  const { userDetails } = useAuthState();
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [renameLoading, setRenameLoading] = useState(false);
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [newName, setNewName] = useState(conversation.name || '');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const members = conversation.members.filter((member) => member.main_id !== userDetails?.id);

  const lastMessage = conversation.messages[conversation.messages.length - 1] || null;

  const unreadCount = useMemo(() => {
    if (typeof conversation.unread_count === 'number' && !Number.isNaN(conversation.unread_count)) {
      return conversation.unread_count;
    }
    if (!conversation.messages?.length) {
      return 0;
    }
    const currentMember = conversation.members.find((member) => member.main_id === userDetails?.id);
    if (!currentMember) {
      return 0;
    }
    return conversation.messages.filter(
      (message) => !message.is_read && String(message.conversation_member_id) !== String(currentMember.id),
    ).length;
  }, [conversation, userDetails?.id]);

  // Format last message content
  const getLastMessageText = () => {
    if (!lastMessage) return t('CONVERSATIONS.MESSAGES.NO_MESSAGES');

    // Handle system messages
    if (lastMessage.type === 'system' && lastMessage.metadata) {
      const actorName = lastMessage.metadata.actor_name || t('CONVERSATIONS.LIST.UNKNOWN');

      switch (lastMessage.metadata.event_type) {
        case 'conversation_renamed':
          if (!lastMessage.metadata.old_name && lastMessage.metadata.new_name) {
            return `${actorName} ${t('CONVERSATIONS.SYSTEM_MESSAGES.SET_NAME_TO')} "${lastMessage.metadata.new_name}"`;
          } else if (lastMessage.metadata.old_name && !lastMessage.metadata.new_name) {
            return `${actorName} ${t('CONVERSATIONS.SYSTEM_MESSAGES.REMOVED_NAME')} "${lastMessage.metadata.old_name}"`;
          } else {
            return `${actorName} ${t('CONVERSATIONS.SYSTEM_MESSAGES.RENAMED_FROM')} "${
              lastMessage.metadata.old_name
            }" ${t('CONVERSATIONS.SYSTEM_MESSAGES.TO')} "${lastMessage.metadata.new_name}"`;
          }
        case 'member_added':
          const addedNames =
            lastMessage.metadata.member_names ||
            (lastMessage.metadata.member_name ? [lastMessage.metadata.member_name] : []);
          if (addedNames.length === 1) {
            return `${actorName} ${t('CONVERSATIONS.SYSTEM_MESSAGES.ADDED')} ${addedNames[0]}`;
          } else if (addedNames.length === 2) {
            return `${actorName} ${t('CONVERSATIONS.SYSTEM_MESSAGES.ADDED')} ${addedNames[0]} and ${addedNames[1]}`;
          } else if (addedNames.length > 2) {
            const lastMember = addedNames[addedNames.length - 1];
            const otherMembers = addedNames.slice(0, -1).join(', ');
            return `${actorName} ${t('CONVERSATIONS.SYSTEM_MESSAGES.ADDED')} ${otherMembers} and ${lastMember}`;
          } else {
            return `${actorName} ${t('CONVERSATIONS.SYSTEM_MESSAGES.ADDED')} a member`;
          }
        case 'member_removed':
          return `${actorName} ${t('CONVERSATIONS.SYSTEM_MESSAGES.REMOVED')} ${lastMessage.metadata.member_name}`;
        case 'member_left':
          return `${actorName} ${t('CONVERSATIONS.SYSTEM_MESSAGES.LEFT')}`;
        default:
          return t('CONVERSATIONS.SYSTEM_MESSAGES.SYSTEM_MESSAGE');
      }
    }

    // Handle deleted messages
    if (lastMessage.deleted) {
      return t('CONVERSATIONS.MESSAGES.MESSAGE_DELETED');
    }

    // Handle regular messages with content
    if (lastMessage.content && lastMessage.content.trim() !== '') {
      return lastMessage.content;
    }

    // Handle messages with attachments only
    if (Array.isArray(lastMessage.attachments) && lastMessage.attachments.length > 0) {
      const sender = conversation.members.find((m) => m.id === lastMessage.conversation_member_id);
      const senderName = sender ? sender.first_name : t('CONVERSATIONS.LIST.UNKNOWN');
      return `${senderName} ${t('CONVERSATIONS.MESSAGES.SENT_FILE')}`;
    }

    return t('CONVERSATIONS.MESSAGES.NO_MESSAGES');
  };

  const lastMessageText = getLastMessageText();

  // Only show up to 3 avatars, and if more, show a "+N" avatar
  const maxAvatars = 2;
  const hasPicture = Boolean(conversation.picture);
  const visibleMembers = hasPicture ? [] : members.slice(0, maxAvatars);
  const extraCount = hasPicture ? 0 : Math.max(0, conversation.members.length - maxAvatars);

  // Find department name if department is different
  let departmentName: string | null = null;
  if (
    conversation.department_id &&
    activeDepartment &&
    conversation.department_id !== activeDepartmentId &&
    Array.isArray(departments)
  ) {
    const deptObj = departments.find((dept: any) => String(dept.id) === String(conversation.department_id));
    departmentName = deptObj && deptObj.company ? deptObj.company : null;
  }

  const isCreator = conversation.creator_main_id === userDetails?.id;

  const handleRenameClick = () => {
    setNewName(conversation.name || '');
    setRenameModalVisible(true);
  };

  const handleRenameOk = async () => {
    try {
      setRenameLoading(true);
      await apiV3(`v3/conversations/${conversation.id}/rename`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: newName }),
      });
      message.success(t('CONVERSATIONS.DETAILS.CONVERSATION_RENAMED'));
      setRenameModalVisible(false);
      if (onConversationUpdate) {
        onConversationUpdate();
      }
    } catch (error) {
      handleError(error);
    } finally {
      setRenameLoading(false);
    }
  };

  const handleRenameCancel = () => {
    setRenameModalVisible(false);
  };

  const handleDeleteClick = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('CONVERSATIONS.DETAILS.DELETE_CONVERSATION'),
      content: t('CONVERSATIONS.DETAILS.DELETE_CONVERSATION_CONFIRM'),
      okText: t('GLOBAL.DELETE'),
      okType: 'danger',
      cancelText: t('GLOBAL.CANCEL'),
      onOk: async () => {
        try {
          await apiV3(`v3/conversations/${conversation.id}`, { method: 'DELETE' });
          message.success(t('CONVERSATIONS.DETAILS.CONVERSATION_DELETED'));
          if (onConversationDeleted) {
            onConversationDeleted(conversation.id);
          }
          if (onConversationUpdate) {
            onConversationUpdate();
          }
        } catch (error) {
          handleError(error);
        }
      },
    });
  };

  const handleOpenChangePicture = () => {
    fileInputRef.current?.click();
  };

  const handlePictureSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const hide = message.loading(t('CONVERSATIONS.UPLOADING_PICTURE'), 0);
    setUploadingPicture(true);

    try {
      const formData = new FormData();
      formData.append('picture', file, file.name);

      console.log('Uploading file:', file.name, 'Size:', file.size, 'Type:', file.type);

      await apiV3<{ picture: string | null }>(`v3/conversations/${conversation.id}/picture`, {
        method: 'POST',
        body: formData as any,
        // No need to set headers - apiV3 will automatically detect FormData and handle Content-Type
      });

      message.success(t('CONVERSATIONS.PICTURE_UPDATED'));
      if (onConversationUpdate) {
        onConversationUpdate();
      }
    } catch (error) {
      handleError(error);
      message.error(t('CONVERSATIONS.PICTURE_UPDATE_ERROR'));
    } finally {
      hide();
      setUploadingPicture(false);
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  const handleLeaveConversation = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('CONVERSATIONS.LEAVE_CONVERSATION'),
      content: t('CONVERSATIONS.LEAVE_CONVERSATION_CONFIRM'),
      okText: t('CONVERSATIONS.LEAVE_CONVERSATION'),
      cancelText: t('GLOBAL.CANCEL'),
      okButtonProps: { danger: true },
      onOk: () =>
        apiV3(`v3/conversations/${conversation.id}/members/leave`, {
          method: 'DELETE',
        })
          .then(() => {
            message.success(t('CONVERSATIONS.LEFT_CONVERSATION_SUCCESS'));
            if (onConversationDeleted) {
              onConversationDeleted(conversation.id);
            }
            if (onConversationUpdate) {
              onConversationUpdate();
            }
          })
          .catch((error) => {
            handleError(error);
            message.error(t('CONVERSATIONS.LEAVE_CONVERSATION_ERROR'));
            throw error;
          }),
    });
  };

  const menu = isCreator ? (
    <Menu>
      <Menu.Item
        key="rename"
        onClick={({ domEvent }) => {
          domEvent.stopPropagation();
          handleRenameClick();
        }}
      >
        {t('CONVERSATIONS.DETAILS.RENAME_CONVERSATION')}
      </Menu.Item>
      <Menu.Item
        key="changePicture"
        onClick={({ domEvent }) => {
          domEvent.stopPropagation();
          handleOpenChangePicture();
        }}
        disabled={uploadingPicture}
      >
        {t('CONVERSATIONS.CHANGE_PICTURE')}
      </Menu.Item>
      <Menu.Item
        key="leave"
        onClick={({ domEvent }) => {
          domEvent.stopPropagation();
          handleLeaveConversation();
        }}
      >
        {t('CONVERSATIONS.LEAVE_CONVERSATION')}
      </Menu.Item>
      <Menu.Item
        key="delete"
        danger
        onClick={({ domEvent }) => {
          domEvent.stopPropagation();
          handleDeleteClick();
        }}
      >
        {t('CONVERSATIONS.DETAILS.DELETE_CONVERSATION')}
      </Menu.Item>
    </Menu>
  ) : null;

  return (
    <div className={className}>
      <div className="avatars">
        {hasPicture ? (
          <Avatar src={conversation.picture} size={40} />
        ) : (
          <>
            {visibleMembers.map((member, idx) => (
              <Avatar key={member.id} src={member.avatar} style={{ zIndex: maxAvatars - idx }}>
                {member.initials}
              </Avatar>
            ))}
            {extraCount > 0 && (
              <Avatar
                className="extra-avatar"
                style={{
                  backgroundColor: '#f0f0f0',
                  color: '#666',
                  zIndex: 0,
                }}
                size="small"
              >
                +{extraCount}
              </Avatar>
            )}
          </>
        )}
      </div>
      <div className="content">
        <h4>
          {conversation.name ||
            members.map((member) => (member.full_name.trim() == '' ? member.email : member.full_name)).join(', ')}
        </h4>
        {departmentName && (
          <div
            className="department-name"
            style={{
              color: '#969696',
              fontWeight: 'normal',
              fontSize: 12,
              marginBottom: 2,
              marginTop: 2,
              lineHeight: 1.2,
            }}
          >
            ({departmentName})
          </div>
        )}
        <p className="description">{lastMessageText}</p>
        {lastMessage && (
          <p className="date">{convertUtcToTimezoneDateAndTime(lastMessage.created_at, activeDepartment)}</p>
        )}
      </div>
      <div className="status">
        {unreadCount > 0 && <div className="unread-badge">{unreadCount > 99 ? '99+' : unreadCount}</div>}
      </div>
      {isCreator && (
        <div className="menu-icon">
          <Dropdown overlay={menu!} trigger={['click']} placement="bottomRight">
            <i className="icon-ellipsis" style={{ fontSize: 16, color: '#8e8e93' }} />
          </Dropdown>
        </div>
      )}
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={handlePictureSelected}
      />
      {isCreator && (
        <Modal
          title={t('CONVERSATIONS.DETAILS.RENAME_CONVERSATION')}
          visible={renameModalVisible}
          onOk={handleRenameOk}
          onCancel={handleRenameCancel}
          confirmLoading={renameLoading}
          okText={t('CONVERSATIONS.DETAILS.RENAME_CONVERSATION')}
        >
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t('CONVERSATIONS.CONVERSATION_NAME_PLACEHOLDER')}
            maxLength={100}
            size="large"
          />
        </Modal>
      )}
    </div>
  );
};

export default styled(ConversationItem)`
  display: flex;
  gap: 10px;
  padding-left: 0;
  .avatars {
    display: flex;
    align-items: center;
    position: relative;
    /* Overlap avatars a bit */
    > .ant-avatar {
      margin-left: -15px;
      box-shadow: 0 0 0 1px #fff inset;
      &:first-child {
        margin-left: 0;
      }
    }
    .extra-avatar {
      font-size: 12px;
      min-width: 24px !important;
      height: 24px !important;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-left: -10px;
      border: 1px solid #fff;
      box-shadow: 0 0 0 1px #e8e8e8;
    }
  }
  .content {
    position: relative;
    flex: 1;
    width: 100px;
    h4 {
      font-style: normal;
      font-weight: bold;
      font-size: 14px;
      color: #273140;
      margin-bottom: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .department-name {
      font-weight: normal;
      font-size: 12px;
      color: #969696;
      margin-bottom: 2px;
      margin-top: 2px;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    p {
      font-size: 12px;
      line-height: 18px;
      color: ${colors.grey};
      font-style: normal;
      white-space: normal;

      &.description {
        margin: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        padding-right: 10px;
      }
      &.date {
        font-style: italic;
        font-size: 10px;
        margin-bottom: 0;
      }
    }
  }
  .status {
    display: flex;
    justify-content: center;
    align-content: center;
    flex-direction: column;
  }
  .unread-badge {
    background: ${colors.green};
    border-radius: 10px;
    min-width: 20px;
    height: 20px;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 0 6px;
    color: white;
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
  }
  .menu-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8px;
    margin-left: 8px;
    opacity: 0.7;
    transition: opacity 0.2s;
    &:hover {
      opacity: 1;
    }
  }
`;
