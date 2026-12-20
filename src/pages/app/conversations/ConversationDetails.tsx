import apiV3 from '@/api/v3';
import { useAppState } from '@/hooks/use-app-state';
import { useAuthState } from '@/hooks/use-auth-state';
import { Conversation, ConversationMember } from '@/types/conversations';
import { handleError } from '@/utils';
import { Button, message, Modal, Tabs } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { AddMemberModal, ConversationDetailsProps, FilesTab, MembersTab } from './components';
import { useFileExtraction } from './components/hooks';

const ConversationDetailsContainer = styled.div`
  padding: 20px;
`;

const ConversationDetails: React.FC<ConversationDetailsProps> = ({ className, conversation, onConversationUpdate }) => {
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();
  const { userDetails } = useAuthState();
  const history = useHistory();
  const [members, setMembers] = useState<ConversationMember[]>(conversation.members);
  const [addingMembers, setAddingMembers] = useState<boolean>(false);
  const [addMemberVisible, setAddMemberVisible] = useState<boolean>(false);
  const [selectedUserRecordIds, setSelectedUserRecordIds] = useState<string[]>([]);
  const [startingPrivateConversation, setStartingPrivateConversation] = useState<boolean>(false);
  const [leavingConversation, setLeavingConversation] = useState<boolean>(false);

  const { extractFilesFromMessages } = useFileExtraction();

  useEffect(() => {
    setMembers(conversation.members);
  }, [conversation]);

  const onOpenAddMember = () => {
    setAddMemberVisible(true);
  };

  const onAddMembers = async () => {
    if (!selectedUserRecordIds.length) {
      setAddMemberVisible(false);
      return;
    }
    try {
      setAddingMembers(true);
      await apiV3(`v3/conversations/${conversation.id}/members`, {
        method: 'POST',
        body: JSON.stringify({ userRecordIds: selectedUserRecordIds }),
      });
      message.success(t('CONVERSATIONS.MEMBERS.MEMBERS_ADDED'));
      setAddMemberVisible(false);
      setSelectedUserRecordIds([]);
      onConversationUpdate();
    } catch (error) {
      handleError(error);
    } finally {
      setAddingMembers(false);
    }
  };

  const onMemberClick = (member: ConversationMember) => {
    history.push(`/app/team/collaborators/${member.ressource_record_id}/dashboard`);
  };

  const onStartPrivateConversation = async (member: ConversationMember) => {
    if (startingPrivateConversation || !activeDepartment) return;

    try {
      setStartingPrivateConversation(true);

      // Create or get existing private conversation with this member
      const { response: newConversation } = await apiV3<Conversation>('v3/conversations', {
        method: 'POST',
        body: JSON.stringify({
          departmentId: activeDepartment.id,
          userRecordIds: [member.ressource_record_id],
        }),
      });

      // Navigate to the conversation
      history.push(`/app/conversations/${newConversation.id}`);
      message.success(t('CONVERSATIONS.MEMBERS.STARTED_CONVERSATION_WITH', { name: member.full_name }));

      // Refresh conversations list
      onConversationUpdate();
    } catch (error) {
      handleError(error);
    } finally {
      setStartingPrivateConversation(false);
    }
  };

  const onRemoveMember = (member: ConversationMember) => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('CONVERSATIONS.MEMBERS.REMOVE_MEMBER'),
      content: t('CONVERSATIONS.MEMBERS.REMOVE_MEMBER_CONFIRM'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      cancelText: t('GLOBAL.CANCEL'),
      onOk: async () => {
        try {
          await apiV3(`v3/conversations/${conversation.id}/members/${member.id}`, {
            method: 'DELETE',
          });
          setMembers((prev) => prev.filter((m) => m.id !== member!.id));
          message.success(t('CONVERSATIONS.MEMBERS.MEMBER_REMOVED'));
          onConversationUpdate();
        } catch (error) {
          handleError(error);
        }
      },
    });
  };

  const onLeaveConversation = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('CONVERSATIONS.LEAVE_CONVERSATION'),
      content: t('CONVERSATIONS.LEAVE_CONVERSATION_CONFIRM'),
      okText: t('CONVERSATIONS.LEAVE_CONVERSATION'),
      cancelText: t('GLOBAL.CANCEL'),
      okButtonProps: { danger: true },
      onOk: () => {
        setLeavingConversation(true);
        return apiV3(`v3/conversations/${conversation.id}/members/leave`, {
          method: 'DELETE',
        })
          .then(() => {
            message.success(t('CONVERSATIONS.LEFT_CONVERSATION_SUCCESS'));
            if (onConversationUpdate) {
              onConversationUpdate();
            }
            history.push('/app/conversations');
          })
          .catch((error) => {
            handleError(error);
            message.error(t('CONVERSATIONS.LEAVE_CONVERSATION_ERROR'));
            throw error;
          })
          .finally(() => setLeavingConversation(false));
      },
    });
  };

  const files = extractFilesFromMessages(
    conversation.messages.filter((message) => !message.deleted) || [],
    conversation.members,
  );

  return (
    <ConversationDetailsContainer className={className}>
      <Tabs defaultActiveKey="members">
        <Tabs.TabPane tab={t('CONVERSATIONS.MEMBERS.TITLE')} key="members">
          <MembersTab
            members={members}
            currentUserId={userDetails?.id}
            conversationId={conversation.id}
            onAddMember={onOpenAddMember}
            onViewProfile={onMemberClick}
            onStartPrivateConversation={onStartPrivateConversation}
            onRemoveMember={onRemoveMember}
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab={t('CONVERSATIONS.FILES.TITLE')} key="files">
          <FilesTab files={files} />
        </Tabs.TabPane>
      </Tabs>

      <AddMemberModal
        visible={addMemberVisible}
        loading={addingMembers}
        selectedUserRecordIds={selectedUserRecordIds}
        members={members}
        onCancel={() => setAddMemberVisible(false)}
        onConfirm={onAddMembers}
        onSelectionChange={setSelectedUserRecordIds}
      />

      <Button
        danger
        block
        style={{ marginTop: 24 }}
        onClick={onLeaveConversation}
        loading={leavingConversation}
      >
        {t('CONVERSATIONS.LEAVE_CONVERSATION')}
      </Button>
    </ConversationDetailsContainer>
  );
};

export default ConversationDetails;
