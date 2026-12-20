import apiV3 from '@/api/v3';
import { useAuthState } from '@/hooks/use-auth-state';
import colors from '@/styles/colors';
import { Conversation } from '@/types/conversations';
import { handleError } from '@/utils';
import { Button, Divider, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import ConversationItem from '../components/ConversationItem';
import ModalCreateNewConversation from '../components/ModalCreateNewConversation';
import { useConversationContext } from './ConversationContext';
import ConversationDetails from './ConversationDetails';
import ConversationView from './ConversationView';
import OnboardingModal from './OnboardingModal';

const ConversationsPageContainer = styled.div`
  display: flex;
  height: calc(100vh - 50px - var(--v4-banner, 0px));
`;

const ConversationsList = styled.div`
  flex: 0 0 300px;
  border-right: 1px solid #e8e8e8;
  padding: 20px 0;
  overflow-y: auto;
`;

const ConversationViewContainer = styled.div`
  flex: 1;
`;

const ConversationDetailsContainer = styled.div`
  flex: 0 0 300px;
  border-left: 1px solid #e8e8e8;
  overflow-y: auto;
`;

const ONBOARDING_STORAGE_KEY = 'shyfter_talk_onboarding_seen';

const ConversationsPageContent: React.FC = () => {
  const { t } = useTranslation();
  const { conversations, setConversations } = useConversationContext();
  const [loadingConversations, setLoadingConversations] = useState<boolean>(false);
  const [modalCreateNewConversationVisible, setModalCreateNewConversationVisible] = useState<boolean>(false);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const { conversationId } = useParams<{ conversationId?: string }>();
  const history = useHistory();
  const { userDetails } = useAuthState();

  const getConversations = async () => {
    try {
      setLoadingConversations(true);
      const { response: conversations } = await apiV3<Conversation[]>('v3/conversations');
      setConversations(conversations);
      // If a conversationId is present in the route, set it active
      if (conversationId) {
        const found = conversations.find((c) => String(c.id) === String(conversationId));
        if (found) setActiveConversation(found);
      }
    } catch (error) {
      handleError(error);
    } finally {
      setLoadingConversations(false);
    }
  };

  useEffect(() => {
    getConversations();

    // Check if user has seen onboarding
    const hasSeenOnboarding = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }
  }, []);

  const onNewConversation = () => {
    setModalCreateNewConversationVisible(true);
  };

  const onConversationClick = (conversation: Conversation) => {
    setActiveConversation(conversation);
    history.push(`/app/conversations/${conversation.id}`);
  };

  const onConversationCreated = (conversation: Conversation) => {
    setActiveConversation(conversation);
    history.push(`/app/conversations/${conversation.id}`);
  };

  const handleCloseOnboarding = () => {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    setShowOnboarding(false);
  };

  const handleConversationDeleted = (deletedConversationId: string) => {
    // Clear active conversation if it was the deleted one
    if (activeConversation && activeConversation.id === deletedConversationId) {
      setActiveConversation(null);
    }
    // Redirect to conversations list
    history.push('/app/conversations');
  };

  // Sync active conversation when route changes and conversations already loaded
  useEffect(() => {
    if (!conversationId || conversations.length === 0) {
      setActiveConversation(null);
      return;
    }
    const found = conversations.find((c) => String(c.id) === String(conversationId));
    if (found) setActiveConversation(found);
  }, [conversationId, conversations]);

  return (
    <ConversationsPageContainer>
      <ConversationsList>
        <div style={{ marginBottom: 5, marginRight: 24, marginLeft: 24 }}>
          <Button block type="primary" onClick={onNewConversation}>
            {t('CONVERSATIONS.NEW_CONVERSATION')}
          </Button>
        </div>
        <Divider style={{ marginBottom: 0 }} />
        {loadingConversations && (
          <div style={{ textAlign: 'center' }}>
            <Spin spinning={true} />
          </div>
        )}
        {!loadingConversations &&
          conversations.map((conversation) => {
            const isCreator = conversation.creator_main_id === userDetails?.id;
            return (
              <React.Fragment key={conversation.id}>
                <div
                  onClick={() => onConversationClick(conversation)}
                  style={{
                    cursor: 'pointer',
                    padding: '24px',
                    backgroundColor:
                      conversation.id == conversationId && isCreator
                        ? '#d2ddff'
                        : isCreator
                        ? '#E7ECFC'
                        : conversation.id == conversationId
                        ? colors.greyLight
                        : undefined,
                  }}
                >
                  <ConversationItem
                    conversation={conversation}
                    onConversationUpdate={getConversations}
                    onConversationDeleted={handleConversationDeleted}
                  />
                </div>
                <Divider style={{ margin: 0 }} />
              </React.Fragment>
            );
          })}
      </ConversationsList>
      <ConversationViewContainer>
        {activeConversation ? (
          <ConversationView conversation={activeConversation} />
        ) : (
          <div style={{ textAlign: 'center', paddingTop: '50px' }}>
            <h2>{t('CONVERSATIONS.LIST.NO_CONVERSATIONS')}</h2>
          </div>
        )}
      </ConversationViewContainer>
      <ConversationDetailsContainer>
        {activeConversation && (
          <ConversationDetails
            conversation={activeConversation}
            onConversationUpdate={() => {
              getConversations();
              setActiveConversation(null);
              if (!activeConversation) {
                history.push('/app/conversations');
              }
            }}
          />
        )}
      </ConversationDetailsContainer>
      <ModalCreateNewConversation
        visible={modalCreateNewConversationVisible}
        setVisible={setModalCreateNewConversationVisible}
        getConversations={getConversations}
        onConversationCreated={onConversationCreated}
      />
      <OnboardingModal visible={showOnboarding} onClose={handleCloseOnboarding} />
    </ConversationsPageContainer>
  );
};

const ConversationsPage: React.FC = () => {
  return <ConversationsPageContent />;
};

export default ConversationsPage;
