import { showsPendingCollaborators } from '@/lib/pendingCollaborators';
import { setToken } from '@/actions';
import apiV3 from '@/api/v3';
import { openAiAgent } from '@/components/ai-agent/events';
import { WHATS_NEW_SEEN_EVENT, fetchUnseenCount } from '@/components/ai-agent/whatsnew';
import Icon from '@/components/icon/Icon';
import { usePusher } from '@/components/PusherProvider';
import AuthContext from '@/context';
import { AppEvents } from '@/events';
import { on } from '@/events/bus';
import { openReportDownload } from '@/lib/reportDownload';
import { useGetSmartAnalyticsStatus } from '@/pages/app/components/hooks';
import AppContext from '@/pages/app/context';
import { useConversationContext } from '@/pages/app/conversations/ConversationContext';
import { canAccessPayroll } from '@/pages/app/payroll/levels';
import { default as Colors, default as colors } from '@/styles/colors';
import { Conversation, ConversationMessage } from '@/types/conversations';
import { FeatureGroup, FeatureSlug, PackSlug } from '@/types/feature-slugs.generated';
import { IHeaderBadges } from '@/types/header-badges.model';
import {
  getOutsourceAgencyLogo,
  handleError,
  hasFeature,
  hasGroup,
  hasPack,
  isClockingAccount,
  isTrial,
  landingWeek,
  now,
} from '@/utils';
import { DownOutlined } from '@ant-design/icons';
import { useQueryClient } from '@tanstack/react-query';
import { Avatar, Badge, Button, Dropdown, Select, Tooltip, message, notification } from 'antd';
import moment from 'moment';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import i18n from '../../../i18n';
import ModalAutoPlanningReady from '../hours/manage/components/modal-auto-planning-ready';
import { store as manageStore } from '../hours/manage/redux/store';
import MenuClocking from '../menus/MenuClocking';
import MenuDocuments from '../menus/MenuDocuments';
import MenuHours from '../menus/MenuHours';
import MenuNotifications from '../menus/MenuNotifications';
import MenuReports from '../menus/MenuReports';
import MenuSmartAnalytics from '../menus/MenuSmartAnalytics';
import MenuSuperAdmin from '../menus/MenuSuperAdmin';
import MenuTeam from '../menus/MenuTeam';
import MenuUser from '../menus/MenuUser';
import CommandsModal from './CommandsModal';
import ModalPayingOption from './ModalPayingOption';
import ModalPayingOptionConfirm from './ModalPayingOptionConfirm';

const { Option } = Select;

interface Props {
  className?: string;
}

const desactivateLink = (e: any) => {
  e.preventDefault();
};

const Header: React.FC<Props> = ({ className }) => {
  const { state: appContextState, dispatch: appContextDispatch } = useContext(AppContext);
  const {
    dispatch: authContextDispatch,
    state: { userDetails, impersonate },
  } = useContext(AuthContext);
  const {
    conversations,
    setConversations,
    addMessageToConversation,
    updateMessageInConversation,
    updateConversation,
    setOnlineMembers,
    addTypingUser,
    removeTypingUser,
  } = useConversationContext();
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { smartAnalyticsStatus } = useGetSmartAnalyticsStatus();

  const { pathname } = useLocation();
  const {
    activeSection,
    activeDepartment,
    activeDepartmentId,
    sections,
    departments,
    resources,
    badges,
    features,
    featuresContext,
  } = appContextState;

  const outsourceAgencyLogo = getOutsourceAgencyLogo(activeDepartment, featuresContext);

  const [showNotification, setShowNotification] = useState<boolean>(false);
  const [modalPayingOptionVisible, setModalPayingOptionVisible] = useState<boolean>(false);
  const [modalPayingOptionConfirmVisible, setModalPayingOptionConfirmVisible] = useState<boolean>(false);
  const [localBadges, setLocalBadges] = useState<IHeaderBadges | undefined>(undefined);
  // Nombre d'articles "Quoi de neuf" publiés depuis la dernière consultation du panneau.
  const [whatsNewCount, setWhatsNewCount] = useState<number>(0);
  const history = useHistory();
  const pusher = usePusher();

  const [autoPlanningModalVisible, setAutoPlanningModalVisible] = useState<boolean>(false);
  const [autoPlanningSchedule, setAutoPlanningSchedule] = useState<any | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    setLocalBadges(badges);
  }, [badges]);

  // Extinction du badge des nouveautés. Effet séparé du chargement ci-dessous et monté
  // une seule fois : quand les deux partageaient le garde-fou sur activeDepartmentId, un
  // passage à vide retirait le listener sans le réattacher, et le badge restait allumé.
  useEffect(() => {
    const handleSeen = () => setWhatsNewCount(0);
    window.addEventListener(WHATS_NEW_SEEN_EVENT, handleSeen);

    return () => {
      window.removeEventListener(WHATS_NEW_SEEN_EVENT, handleSeen);
    };
  }, []);

  // Nombre d'articles publiés depuis la dernière consultation : un appel léger (un
  // entier). Silencieux en cas d'échec, ce n'est qu'un rappel visuel et il ne doit rien
  // casser dans le header.
  useEffect(() => {
    if (!activeDepartmentId) {
      return;
    }

    let cancelled = false;

    fetchUnseenCount(i18n.language)
      .then(({ count }) => {
        if (!cancelled) {
          setWhatsNewCount(count || 0);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWhatsNewCount(0);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeDepartmentId]);

  useEffect(() => {
    on({
      [AppEvents.Department['ai-auto-report-success']]: ({ reportId, data }) => {
        notification.success({
          message: t('AI_REPORTS.NOTIFICATIONS.SUCCESS_TITLE'),
          description: t('AI_REPORTS.NOTIFICATIONS.SUCCESS_DESCRIPTION'),
        });
      },
      [AppEvents.Department['ai-auto-report-failed']]: ({ reportId, data }) => {
        notification.error({
          message: t('AI_REPORTS.NOTIFICATIONS.FAILED_TITLE'),
          description: t('AI_REPORTS.NOTIFICATIONS.FAILED_DESCRIPTION'),
        });
      },
      [AppEvents.Department['ai-auto-planning-success']]: (payload: any) => {
        const generatedSchedule =
          payload?.generated_schedule ?? payload?.result?.generated_schedule ?? payload?.data?.generated_schedule;
        if (!generatedSchedule) {
          return;
        }
        setAutoPlanningSchedule(generatedSchedule);
        setAutoPlanningModalVisible(true);
      },
    });
  }, [t]);

  // Listen to payslip extraction completion event globally
  useEffect(() => {
    if (!pusher || !userDetails || !activeDepartmentId) return;

    const channel = pusher.channel(`private-App.User.${userDetails.id}.Department.${activeDepartmentId}`);
    if (!channel) return;

    // Only listen to the global completion event (when all extracts are done)
    // This event is sent only when payslip_file_id is null and log_id is present
    const handleCompleted = (data: any) => {
      if (data.log_id && !data.payslip_file_id) {
        // Invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: ['get-payslips-by-log'] });
        queryClient.invalidateQueries({ queryKey: ['get-payslip-log'] });
        queryClient.invalidateQueries({ queryKey: ['get-payslips-history'] });
        queryClient.invalidateQueries({ queryKey: ['get-payslips-list'] });

        // Show notification for global completion
        if (data.success) {
          const stats = data.data?.stats;
          if (stats) {
            notification.success({
              message: t('PAYSLIPS.EXTRACT_ALL.COMPLETED'),
              description: t('PAYSLIPS.EXTRACT_ALL.SUCCESS', {
                successful: stats.successful || 0,
                failed: stats.failed || 0,
              }),
              duration: 5,
            });
          } else {
            notification.success({
              message: t('PAYSLIPS.EXTRACT_ALL.COMPLETED'),
              description: t('PAYSLIPS.EXTRACT_ALL.COMPLETED'),
              duration: 5,
            });
          }
        } else {
          notification.error({
            message: t('PAYSLIPS.EXTRACT_ALL.FAILED'),
            description: data.error || t('PAYSLIPS.EXTRACT_ALL.FAILED'),
            duration: 5,
          });
        }
      }
    };

    channel.bind('payslip.extraction.completed', handleCompleted);

    return () => {
      channel.unbind('payslip.extraction.completed', handleCompleted);
    };
  }, [pusher, userDetails, activeDepartmentId, t, queryClient]);

  const conversationChannelsRef = useRef<Map<string, any>>(new Map());
  const conversationIdsRef = useRef<string>('');
  const previousPathnameRef = useRef<string>(pathname);
  const getConversationUnreadCount = useCallback(
    (conversation: Conversation) => {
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
    },
    [userDetails?.id],
  );
  const totalUnreadCount = useMemo(() => {
    return conversations.reduce((total, conv) => total + getConversationUnreadCount(conv), 0);
  }, [conversations, getConversationUnreadCount]);

  const getConversations = async () => {
    if (activeDepartment?.params?.shyfter_talk === false) {
      setConversations([]);
      return;
    }
    try {
      const { response: conversations } = await apiV3<Conversation[]>('v3/conversations');
      // Merge with existing conversations to preserve messages that were added via Pusher
      setConversations((prev: Conversation[]) => {
        // If this is the first load (prev is empty), just use server data
        if (prev.length === 0) {
          return conversations;
        }

        const conversationsMap = new Map(conversations.map((c) => [c.id, c]));
        return prev
          .map((existingConv: Conversation) => {
            const serverConv = conversationsMap.get(existingConv.id);
            if (!serverConv) return existingConv;

            // Merge: use server data but preserve messages that exist in both (from Pusher events)
            const existingMessageIds = new Set(existingConv.messages.map((m: ConversationMessage) => m.id));
            const serverMessageIds = new Set(serverConv.messages.map((m: ConversationMessage) => m.id));

            // Combine messages: use server messages, but add any local messages not in server
            const allMessages = [...serverConv.messages];
            existingConv.messages.forEach((msg: ConversationMessage) => {
              // Preserve local messages not yet on server (e.g., just added via Pusher)
              if (!serverMessageIds.has(msg.id)) {
                allMessages.push(msg);
              }
            });

            // Sort by created_at
            allMessages.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

            return {
              ...serverConv,
              messages: allMessages,
            };
          })
          .concat(
            // Add any new conversations from server that weren't in prev
            conversations.filter((c: Conversation) => !prev.some((p: Conversation) => p.id === c.id)),
          );
      });
    } catch (error) {
      handleError(error);
    }
  };

  useEffect(() => {
    getConversations();
  }, [activeDepartment, features]);

  // Refetch conversations when navigating away from conversations page
  useEffect(() => {
    const wasOnConversationsPage = previousPathnameRef.current.startsWith('/app/conversations');
    const isOnConversationsPage = pathname.startsWith('/app/conversations');

    // If we just left the conversations page, refetch to update unread counts
    if (wasOnConversationsPage && !isOnConversationsPage) {
      getConversations();
    }

    previousPathnameRef.current = pathname;
  }, [pathname, features]);

  // Track conversation IDs changes separately to avoid re-subscription on message updates
  useEffect(() => {
    if (!pusher || conversations.length === 0 || !activeDepartment || !userDetails) return;
    if (activeDepartment.params?.shyfter_talk === false) return;

    // Create a stable reference to conversation IDs to detect changes
    const conversationIds = conversations
      .map((c) => c.id)
      .sort()
      .join(',');

    // Only re-subscribe if conversation IDs actually changed (not when messages change)
    if (conversationIds === conversationIdsRef.current && conversationChannelsRef.current.size > 0) return;

    conversationIdsRef.current = conversationIds;

    // Unsubscribe from old channels that are no longer in the list
    const currentIds = new Set(conversations.map((c) => c.id));
    conversationChannelsRef.current.forEach((channel, conversationId) => {
      if (!currentIds.has(conversationId)) {
        pusher.unsubscribe(`presence-conversations-${conversationId}`);
      }
    });

    const newChannels = new Map(conversationChannelsRef.current);

    conversations.forEach((conversation) => {
      // Skip if already subscribed
      if (newChannels.has(conversation.id)) return;

      const channelName = `presence-conversations-${conversation.id}`;
      const channel = pusher.subscribe(channelName);

      // Listen for new messages
      channel.bind('conversations.message.created', (message: ConversationMessage) => {
        // System messages don't need member lookup for notifications
        const isSystemMessage = message.type === 'system';

        if (isSystemMessage) {
          // Get the latest conversation from state to ensure we have current data
          const currentConversation = conversations.find((c) => c.id === conversation.id);

          // Check if this system message already exists (by ID) to avoid duplicates
          if (currentConversation && currentConversation.messages.some((m) => m.id === message.id)) {
            return; // Message already exists, skip
          }

          // Just add system message to conversation, no notifications
          addMessageToConversation(conversation.id, message);

          // If this is a rename event, update conversation name instantly
          if (message.metadata?.event_type === 'conversation_renamed') {
            updateConversation(conversation.id, { name: message.metadata.new_name });
          }

          return;
        }

        // Find the member whose main_id matches the current userDetails.id
        const member = conversation.members.find((member) => message.conversation_member_id == member.id);

        if (!member) return;

        const isOwn = member.main_id == userDetails.id;

        addMessageToConversation(conversation.id, message);

        // Play notification sound if not own message and tab is not focused
        if (!isOwn && document.hidden) {
          const audio = new Audio(process.env.PUBLIC_URL + '/new-message-notification.mp3');
          audio.play().catch((error) => {
            // Silently fail if audio play is blocked by browser
            console.log('Audio play prevented:', error);
          });
        }

        // Show notification and update unread count if not in the conversation
        if (window.location.pathname !== `/app/conversations/${conversation.id}` && !isOwn) {
          // Update unread count without refetching
          const currentConversation = conversations.find((c) => c.id === conversation.id);
          if (currentConversation) {
            updateConversation(conversation.id, {
              unread_count: (currentConversation.unread_count || 0) + 1,
            });
          }

          notification.info({
            message: member.full_name,
            description: message.content,
            btn: (
              <Button
                type="primary"
                onClick={() => {
                  history.push(`/app/conversations/${conversation.id}`);
                }}
              >
                View message
              </Button>
            ),
          });
        }
      });

      channel.bind('conversations.message.deleted', (payload: { id: string; deleted?: boolean }) => {
        if (!payload?.id) {
          return;
        }
        updateMessageInConversation(conversation.id, payload.id, { deleted: true });
      });

      channel.bind('conversation.member.removed', (payload: { conversation_id: string; member_id: string }) => {
        if (!payload?.member_id || !payload?.conversation_id) {
          return;
        }

        const removedMember = conversation.members.find((member) => member.id === payload.member_id);

        if (!removedMember) {
          return;
        }

        const isCurrentUser = String(removedMember.main_id) === String(userDetails?.id);

        if (isCurrentUser) {
          setConversations((prev) => prev.filter((conv) => String(conv.id) !== String(payload.conversation_id)));

          if (window.location.pathname === `/app/conversations/${payload.conversation_id}`) {
            history.push('/app/conversations');
          }
        }
      });

      channel.bind('conversation.deleted', (payload: { conversation_id: string }) => {
        if (!payload?.conversation_id) {
          return;
        }

        setConversations((prevConversations) =>
          prevConversations.filter((c) => String(c.id) !== String(payload.conversation_id)),
        );

        if (window.location.pathname === `/app/conversations/${payload.conversation_id}`) {
          history.push('/app/conversations');
        }
      });

      channel.bind('conversation.picture.updated', (payload: { conversation_id: string; picture: string | null }) => {
        if (!payload?.conversation_id) {
          return;
        }

        setConversations((prevConversations) =>
          prevConversations.map((c) =>
            String(c.id) === String(payload.conversation_id) ? { ...c, picture: payload.picture } : c,
          ),
        );

        updateConversation(conversation.id, { picture: payload.picture });
      });

      // Listen for conversation updates
      channel.bind('conversation.created', (data: any) => {
        // Refresh conversations list
        getConversations();
      });

      // Listen for conversation renamed
      channel.bind('conversation.renamed', (data: any) => {
        // Update conversation name in the list
        updateConversation(data.conversation_id, { name: data.new_name });
      });

      // Listen for presence events
      channel.bind('pusher:subscription_succeeded', (members: any) => {
        setOnlineMembers((prev) => {
          const newMap = new Map(prev);
          const membersArray = Object.values(members.members || {}).map((member: any) => ({
            ...member,
            id: String(member.id),
          }));
          newMap.set(conversation.id, membersArray);
          return newMap;
        });
      });

      channel.bind('pusher:member_added', (member: any) => {
        setOnlineMembers((prev) => {
          const newMap = new Map(prev);
          const currentMembers = newMap.get(conversation.id) || [];
          const newMember = {
            ...member,
            id: String(member.id),
          };
          newMap.set(conversation.id, [...currentMembers, newMember]);
          return newMap;
        });
      });

      channel.bind('pusher:member_removed', (member: any) => {
        setOnlineMembers((prev) => {
          const newMap = new Map(prev);
          const currentMembers = newMap.get(conversation.id) || [];
          newMap.set(
            conversation.id,
            currentMembers.filter((m: any) => m.id !== String(member.id)),
          );
          return newMap;
        });
      });

      // Listen for typing events
      channel.bind('client-typing.started', (data: any) => {
        if (data.userId !== userDetails?.id) {
          addTypingUser(conversation.id, data.userId);
        }
      });

      channel.bind('client-typing.stopped', (data: any) => {
        if (data.userId !== userDetails?.id) {
          removeTypingUser(conversation.id, data.userId);
        }
      });

      newChannels.set(conversation.id, channel);
    });

    conversationChannelsRef.current = newChannels;
  }, [pusher, conversations, activeDepartment, userDetails]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      conversationChannelsRef.current.forEach((channel, conversationId) => {
        if (pusher) {
          pusher.unsubscribe(`presence-conversations-${conversationId}`);
        }
      });
    };
  }, [pusher]);

  useEffect(() => {
    if (pusher && activeDepartment) {
      // Subscribe to the channels using the private method
      const badgesChannel = pusher.subscribe(`private-department-${activeDepartment.id}`);

      badgesChannel.bind('badges', (message: any) => {
        appContextDispatch({
          type: 'SET_BADGES',
          payload: message.badges,
        });
      });

      // Listen for new conversation notifications
      badgesChannel.bind('conversation.member.added', (data: any) => {
        // Refresh conversations list
        getConversations();

        // Show notification if not on conversations page and not the creator
        // Convert both to strings for comparison to avoid type mismatch
        const isCreator = String(data.creator_main_id) === String(userDetails?.id);

        if (!window.location.pathname.startsWith('/app/conversations') && !isCreator) {
          notification.info({
            message: t('CONVERSATIONS.NOTIFICATIONS.NEW_CONVERSATION_TITLE'),
            description: t('CONVERSATIONS.NOTIFICATIONS.NEW_CONVERSATION_DESCRIPTION'),
            btn: (
              <Button
                type="primary"
                onClick={() => {
                  history.push(`/app/conversations/${data.conversation_id}`);
                  notification.close(`conversation-${data.conversation_id}`);
                }}
              >
                {t('CONVERSATIONS.NOTIFICATIONS.VIEW_CONVERSATION')}
              </Button>
            ),
            key: `conversation-${data.conversation_id}`,
          });
        }
      });

      // Listen for conversation deletion
      badgesChannel.bind('conversation.deleted', (data: any) => {
        // Remove conversation from list
        setConversations((prev: Conversation[]) => prev.filter((c: Conversation) => c.id !== data.conversation_id));

        // If currently viewing the deleted conversation, redirect to conversations list
        if (window.location.pathname === `/app/conversations/${data.conversation_id}`) {
          history.push('/app/conversations');
        }
      });

      const notificationsChannel = pusher.subscribe(
        `private-App.User.${userDetails?.id}.Department.${activeDepartment.id}`,
      );

      // Helper to handle notification events
      const handleNotificationEvent = (message: any) => {
        if (!message || !message.id || !message.type) return;
        if (activeDepartmentId) {
          openNotification(message, activeDepartmentId);
        }
        // Use localBadges to ensure we always have the latest badges state
        setLocalBadges((prevBadges) => {
          const updatedBadges = {
            ...prevBadges,
            notifications: {
              unread: (prevBadges?.notifications?.unread || 0) + 1,
            },
          } as IHeaderBadges;
          appContextDispatch({
            type: 'SET_BADGES',
            payload: updatedBadges,
          });
          return updatedBadges;
        });
      };

      // Bind to all events on the channel
      notificationsChannel.bind_global((eventName: string, message: any) => {
        handleNotificationEvent(message);
      });

      return () => {
        // Leave the channels on cleanup
        pusher.unbind(`private-department-${activeDepartment.id}`);
        pusher.unbind(`private-App.User.${userDetails?.id}.Department.${activeDepartment.id}`);
      };
    }
  }, [pusher, activeDepartment, activeDepartmentId, userDetails?.id, appContextDispatch]);

  useEffect(() => {
    if (sections && sections.length === 1) {
      appContextDispatch({
        type: 'SET_ACTIVE_SECTION',
        payload: sections[0].id,
      });
    }
  }, [sections, appContextDispatch]);

  const handleSectionChange = (value: string | undefined) => {
    appContextDispatch({
      type: 'SET_ACTIVE_SECTION',
      payload: value || undefined,
    });
  };

  const handleDepartmentChange = (value: string | null) => {
    if (value && activeDepartment?.id !== value) {
      const department = departments?.find((x) => x.id === value);
      if (department) {
        appContextDispatch({
          type: 'SET_ACTIVE_DEPARTMENT',
          payload: department?.id,
        });
        authContextDispatch({
          type: 'SET_TRIAL_END_DATE',
          payload: department?.trialEndDate || null,
        });
        authContextDispatch({
          type: 'SET_BLOCKED',
          payload: department?.accountType === 'BLOCKED' ? true : false,
        });
        if (isTrial(department)) {
          history.push(`/app/clockings/${moment().format('YYYY-MM-DD')}`);
        } else {
          history.push('/app/dashboard');
        }
      }
    }
  };

  const handleLogout = () => {
    const accessToken = localStorage.getItem('accessToken');
    if (impersonate && accessToken) {
      sessionStorage.removeItem('impersonateToken');
      history.push('/app');
      setToken(authContextDispatch, accessToken);
    } else {
      history.push('/app');
      localStorage.clear();
      manageStore.dispatch({
        type: 'RESET',
      });
      authContextDispatch({
        type: 'RESET',
      });
      appContextDispatch({
        type: 'RESET',
      });
    }
  };

  const local = ['shyfter.test'].some((text) => process.env.REACT_APP_API_URL?.includes(text));
  const staging = ['staging', 'params'].some((text) => process.env.REACT_APP_API_URL?.includes(text));
  const pricing = ['pricing'].some((text) => process.env.REACT_APP_API_URL?.includes(text));

  const onCopyDepartmentDetails = () => {
    const text = `**Account ID**: ${activeDepartment?.accountId}\n**Department ID**: ${activeDepartmentId}\n**Department Name**: ${activeDepartment?.company}\n**Url Super-admin**: https://v3-app.shyfter.co/app/super-admin/accounts/${activeDepartment?.accountId}/${activeDepartmentId} ###\n\n**Atlas account url**: https://atlas.shyfter.co/resources/accounts/${activeDepartment?.accountId} ###\n\n**User id**: ${userDetails?.id}\n**User name**: ${userDetails?.userName}`;
    navigator.clipboard.writeText(text.replaceAll('###', ''));
    message.success('Department details copied to clipboard');
  };

  return (
    <header
      className={className}
      style={{
        backgroundColor: pricing ? colors.red : staging ? colors.orange : local ? colors.blueLightPastel : '#fff',
      }}
    >
      <div className="left">
        <NavLink
          to={
            activeDepartment?.accountType == 'RGPD'
              ? '/app/reports/timesheets'
              : hasPack(featuresContext, PackSlug.OUTSOURCE)
              ? `/app/hours/manage/week/${landingWeek(activeDepartment, featuresContext).format('YYYY-MM-DD')}`
              : isClockingAccount(features)
              ? `/app/clockings/${now().format('YYYY-MM-DD')}`
              : '/app/dashboard'
          }
          className="shyfter-logo menu_dashboard"
        >
          {activeDepartment?.partner?.logo ? (
            <img src={activeDepartment?.partner?.logo} alt={activeDepartment?.partner?.name} />
          ) : outsourceAgencyLogo ? (
            <img src={outsourceAgencyLogo} alt={activeDepartment?.outsourceAgency?.name} />
          ) : (
            <img src={process.env.PUBLIC_URL + '/shyfter-logo.svg'} alt="Shyfter" />
          )}
          {activeDepartment?.partner?.icon ? (
            <img className="logo-icon" src={activeDepartment?.partner?.icon} alt={activeDepartment?.partner?.name} />
          ) : outsourceAgencyLogo ? (
            <img className="logo-icon" src={outsourceAgencyLogo} alt={activeDepartment?.outsourceAgency?.name} />
          ) : (
            <img className="logo-icon" src={process.env.PUBLIC_URL + '/shyfter-logo-min.svg'} alt="Shyfter" />
          )}
        </NavLink>
        <Button
              type="primary"
              onClick={() => {
                location.reload();
              }}
            >
              REFRESH
            </Button>
        {activeDepartment?.accountType !== 'RGPD' && hasFeature(features, FeatureSlug.SECTIONS) && !!sections?.length && (
          <Select
            placeholder={
              activeDepartment?.scheduleParams?.force_section ? t('FORMS.SECTION_PLACEHOLDER') : t('FORMS.ALL_SECTIONS')
            }
            value={activeSection || undefined}
            allowClear
            className="select-section"
            onChange={handleSectionChange}
            style={{ marginRight: 10 }}
            getPopupContainer={(trigger) => trigger.parentNode}
            dropdownMatchSelectWidth={false}
          >
            {!activeDepartment?.scheduleParams?.force_section && sections?.length > 1 && (
              <Option value="">{t('FORMS.ALL_SECTIONS')}</Option>
            )}
            {sections.map((section) => (
              <Option key={`section_${section.id!}`} value={section.id!}>
                {section.name!}
              </Option>
            ))}
          </Select>
        )}
        <nav>
          {activeDepartment?.accountType !== 'RGPD' &&
            hasGroup(features, FeatureGroup.PLANNING) &&
            activeDepartment?.access?.shifts &&
            (hasPack(featuresContext, PackSlug.OUTSOURCE) ? (
              <NavLink
                activeClassName="is-active"
                to={`/app/hours/manage/week/${landingWeek(activeDepartment, featuresContext).format('YYYY-MM-DD')}`}
                className="menu_hours"
              >
                <i className="icon-calendar-alt"></i>
                <span className="text">{t('MENU.SCHEDULE.TITLE')}</span>
              </NavLink>
            ) : (
              <>
                {activeDepartment?.accountType !== 'RGPD' &&
                  hasFeature(features, FeatureSlug.SCHEDULE) &&
                  activeDepartment?.access?.shifts && (
                    <Dropdown
                      overlay={
                        <MenuHours
                          access={activeDepartment?.access}
                          department={activeDepartment}
                          scheduleBadges={badges.schedule}
                        />
                      }
                      placement="bottomLeft"
                      trigger={['click']}
                      getPopupContainer={(trigger) => trigger}
                      className="menu_hours"
                    >
                      <NavLink activeClassName="is-active" to="/app/hours" onClick={desactivateLink}>
                        <i className="icon-calendar-alt"></i>
                        <span className="text">{t('MENU.SCHEDULE.TITLE')}</span>
                        <Badge
                          count={
                            badges.schedule
                              ? (Object.keys(badges.schedule) as Array<keyof typeof badges.schedule>)
                                  .filter(
                                    (key) => key !== 'total' && key !== 'clockin' && key !== 'clockinVerification',
                                  )
                                  .reduce((sum, key) => sum + (badges.schedule?.[key] ?? 0), 0)
                              : 0
                          }
                        />
                      </NavLink>
                    </Dropdown>
                  )}
              </>
            ))}
          {activeDepartment?.accountType !== 'RGPD' &&
            hasFeature(features, FeatureSlug.CLOCKING) &&
            activeDepartment?.access?.clockings && (
              <>
                {!activeDepartment?.clockinParams?.approveFreeclockin && !isTrial(activeDepartment) ? (
                  <Dropdown
                    overlay={
                      <MenuClocking
                        access={activeDepartment?.access}
                        department={activeDepartment}
                        scheduleBadges={badges.schedule}
                      />
                    }
                    placement="bottomLeft"
                    trigger={['click']}
                    getPopupContainer={(trigger) => trigger}
                    className="menu_clockings"
                  >
                    <NavLink
                      activeClassName="is-active"
                      to={`/app/clockings/${landingWeek(activeDepartment, featuresContext)
                        .startOf('week')
                        .format('YYYY-MM-DD')}`}
                      onClick={desactivateLink}
                    >
                      <i className="icon-stopwatch"></i>
                      <span className="text">{t('MENU.CLOCKINGS.TITLE')}</span>
                      <Badge count={badges.schedule?.clockinVerification} />
                    </NavLink>
                  </Dropdown>
                ) : (
                  <NavLink
                    id="menu-clockings"
                    className={`link-only ${pathname.startsWith('/app/clockings') ? 'is-active' : ''}`}
                    activeClassName="is-active"
                    to={`/app/clockings/${landingWeek(activeDepartment, featuresContext)
                      .startOf('week')
                      .format('YYYY-MM-DD')}`}
                  >
                    <i className="icon-stopwatch"></i>
                    <span className="text">{t('MENU.CLOCKINGS.TITLE')}</span>
                  </NavLink>
                )}
              </>
            )}
          {activeDepartment &&
            activeDepartment?.accountType !== 'RGPD' &&
            (hasPack(featuresContext, PackSlug.OUTSOURCE) ? (
              <NavLink
                id="team_menu"
                className={`menu_team ${pathname.startsWith('/app/team') ? 'is-active' : ''}`}
                to="/app/team/collaborators/all"
                style={{ textTransform: 'uppercase', fontSize: 13 }}
              >
                <i className="icon-user"></i>
                <span className="text">{t('MENU.TEAM.TITLE')}</span>
                {showsPendingCollaborators(activeDepartment, badges) && badges.users && (
                  <Badge count={badges.users?.total} />
                )}
              </NavLink>
            ) : (
              <React.Fragment>
                <Dropdown
                  overlay={
                    <MenuTeam
                      resources={resources}
                      department={activeDepartment}
                      teamBadges={badges.team}
                      usersBadges={badges.users}
                      recruitmentBadges={badges.recruitment}
                      totalUnreadCount={totalUnreadCount}
                    />
                  }
                  placement="bottomLeft"
                  trigger={['click']}
                  getPopupContainer={(trigger) => trigger}
                  className="menu_team"
                >
                  <NavLink
                    id="team_menu"
                    className={pathname.startsWith('/app/team') ? 'is-active' : ''}
                    to="/app/team/collaborators/all"
                    style={{ textTransform: 'uppercase', fontSize: 13 }}
                  >
                    <i className="icon-user"></i>
                    <span className="text">{t('MENU.TEAM.TITLE')}</span>
                    {showsPendingCollaborators(activeDepartment, badges) && badges.users && (
                      <Badge count={badges.users?.total} />
                    )}
                  </NavLink>
                </Dropdown>
              </React.Fragment>
            ))}
          {(hasFeature(features, FeatureSlug.WEEK_VIEW) ||
            hasFeature(features, FeatureSlug.CLOCKING) ||
            activeDepartment?.accountType !== 'RGPD') &&
            activeDepartment?.access?.reports &&
            // Un compte Outsource n'a qu'un rapport, le controle des prestations :
            // l'onglet y mene droit plutot que d'ouvrir un menu d'une seule ligne.
            (hasPack(featuresContext, PackSlug.OUTSOURCE) ? (
              <NavLink
                className={pathname.startsWith('/app/reports') ? 'is-active' : ''}
                to="/app/reports/timesheets/default"
                style={{ textTransform: 'uppercase', fontSize: 13 }}
              >
                <i className="icon-chart-bar"></i>
                <span className="text">{t('MENU.REPORTS.TITLE')}</span>
              </NavLink>
            ) : (
              <Dropdown
                overlay={<MenuReports department={activeDepartment} />}
                placement="bottomLeft"
                trigger={['click']}
                getPopupContainer={(trigger) => trigger}
                className="menu_reports"
              >
                <NavLink
                  className={pathname.startsWith('/app/reports') ? 'is-active' : ''}
                  to="/app/reports/timesheets"
                  style={{ textTransform: 'uppercase', fontSize: 13 }}
                >
                  <i className="icon-chart-bar"></i>
                  <span className="text">{t('MENU.REPORTS.TITLE')}</span>
                </NavLink>
              </Dropdown>
            ))}
          {canAccessPayroll(activeDepartment) && (
            /*
              Pas de menu deroulant ici : la section porte deja sa sous-nav, qui liste
              les memes ecrans en permanence et dit lequel est ouvert. Le deroulant
              repetait cette liste une seconde fois, en cachant celui ou l'on est.

              Enfant direct de la nav, comme les autres entrees : tout l'espacement du
              bandeau vient de `nav > a`, et un conteneur intercale laisserait le lien
              sans padding, colle a son icone.
            */
            <NavLink
              id="menu-payroll"
              className={`menu_payroll${pathname.startsWith('/app/payroll') ? ' is-active' : ''}`}
              // La section choisit elle-meme ou atterrir, selon ce que la personne
              // peut faire : cf. la redirection de pages/app/payroll.
              to="/app/payroll"
            >
              <i className="icon-money"></i>
              <span className="text">{t('MENU.PAYROLL.TITLE')}</span>
            </NavLink>
          )}
          {((hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) && activeDepartment?.access?.documents) ||
            (hasFeature(features, FeatureSlug.DIMONA) &&
              activeDepartment?.params?.dimona &&
              activeDepartment?.access?.dimona) ||
            (hasGroup(features, FeatureGroup.PLANNING) &&
              hasFeature(features, FeatureSlug.SCHEDULE_PRINT) &&
              activeDepartment?.access?.shifts &&
              activeDepartment.weeklyReports &&
              activeDepartment.weeklyReports.length > 0)) && (
            <Dropdown
              overlay={<MenuDocuments department={activeDepartment} />}
              placement="bottomLeft"
              trigger={['click']}
              getPopupContainer={(trigger) => trigger}
              className="menu_documents"
            >
              <a className={pathname.startsWith('/app/documents') ? 'is-active' : ''}>
                <i className="icon-doc-text-inv"></i>
                <span className="text">{t('MENU.DOCUMENTS.TITLE')}</span>
              </a>
            </Dropdown>
          )}
          {hasFeature(features, FeatureSlug.SMART_ANALYTICS) && !!smartAnalyticsStatus && (
            <Dropdown
              trigger={['click']}
              placement={'bottomLeft'}
              overlay={<MenuSmartAnalytics />}
              getPopupContainer={(trigger) => trigger}
              className={'menu_smart_analytics'}
            >
              <a className={pathname.startsWith('/app/smart-analytics') ? 'is-active' : ''}>
                <Icon icon={['fas', 'star']} size={'sm'} />
                <span className="text">{t('smart-analytics.title')}</span>
              </a>
            </Dropdown>
          )}
        </nav>
      </div>
      <div className="right">
        <nav style={{ display: 'flex', alignItems: 'center' }}>
          {impersonate && (
            <Button
              type="primary"
              style={{ backgroundColor: colors.purple, borderColor: colors.purple, marginRight: 5 }}
              onClick={() => {
                window.open(`https://atlas.shyfter.co/resources/accounts/${activeDepartment?.accountId}`, '_blank');
              }}
            >
              Atlas
            </Button>
          )}
          {impersonate && (
            <div style={{ marginRight: 10 }}>
              <Tooltip overlay="Click to copy">
                <Button type="ghost" onClick={onCopyDepartmentDetails}>
                  {activeDepartment?.accountId}/{activeDepartmentId}
                </Button>
              </Tooltip>
            </div>
          )}
          {activeDepartment?.params?.shyfter_talk !== false && !hasPack(featuresContext, PackSlug.OUTSOURCE) && (
            <div style={{ marginRight: 10 }}>
              <NavLink to="/app/conversations" activeClassName="is-active">
                <Badge count={totalUnreadCount} style={{ backgroundColor: colors.green }}>
                  <Icon icon={['far', 'comment-dots']} color="#7f8894" width={15} height={15} />
                </Badge>
              </NavLink>
            </div>
          )}
          {!isTrial(activeDepartment!) && activeDepartment?.accountType !== 'RGPD' && (
            <div style={{ marginRight: 10 }}>
              <CommandsModal />
            </div>
          )}
          {hasFeature(features, FeatureSlug.NOTIFICATIONS) && (
            <Dropdown
              overlay={
                <MenuNotifications setShowNotification={setShowNotification} showNotification={showNotification} />
              }
              visible={showNotification}
              placement="bottomLeft"
              align={{
                offset: [-115, 0],
              }}
              trigger={['click']}
              getPopupContainer={(trigger) => trigger}
              overlayStyle={{
                width: 400,
              }}
              onVisibleChange={(visible) => {
                setShowNotification(visible);
              }}
              className="menu_notifications"
            >
              <Badge dot count={badges?.notifications?.unread} style={{ backgroundColor: colors.green }}>
                <i
                  className="icon-bell-alt"
                  style={{ cursor: 'pointer', fontSize: 14 }}
                  onClick={() => {
                    setShowNotification(!showNotification);
                  }}
                />
              </Badge>
            </Dropdown>
          )}
          {activeDepartment?.accountType !== 'RGPD' && (
            // Icône "Aide" -> ouvre le drawer pour TOUS les comptes (onglets Support / Centre d'aide /
            // Nouveautes ; l'onglet Assistant IA avec ai-shyftie, ou l'app ai-coach sur l'ancien pricing).
            <Tooltip
              title={
                whatsNewCount > 0 ? t('MENU.HELP.WHATS_NEW_COUNT', { count: whatsNewCount }) : t('MENU.HELP.TITLE')
              }
            >
              <a
                className="menu_help"
                style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                onClick={() => {
                  // Ouvre sans effacer la conversation en cours (le "+" du panneau en démarre une).
                  // Avec des articles non lus, on ouvre droit sur Nouveautés : sinon le
                  // badge resterait allumé alors que l'utilisateur a répondu à l'appel.
                  openAiAgent(whatsNewCount > 0 ? 'whatsnew' : undefined);
                }}
              >
                <Badge
                  count={whatsNewCount}
                  overflowCount={20}
                  offset={[2, -2]}
                  style={{ backgroundColor: colors.green, boxShadow: 'none' }}
                >
                  <i className="icon-help" style={{ fontSize: 15, color: '#7f8894' }} />
                </Badge>
              </a>
            </Tooltip>
          )}
          <Dropdown
            className="user menu_user"
            overlay={
              <MenuUser
                department={activeDepartment}
                departments={departments}
                handleDepartmentChange={handleDepartmentChange}
                handleLogout={handleLogout}
                userDetails={userDetails}
              />
            }
            trigger={['click']}
            placement="bottomRight"
            getPopupContainer={(trigger) => trigger}
          >
            <span className="as-link">
              <span className="department">{activeDepartment?.company || t('GLOBAL.ALL')}</span>
              <Avatar size={20} src={userDetails?.picture}>
                {userDetails?.initials}
              </Avatar>
              <DownOutlined />
            </span>
          </Dropdown>
          {activeDepartment?.accountType !== 'RGPD' && ['SUPER-ADMIN', 'SSA'].includes(userDetails?.role || '') && (
            <Dropdown
              overlay={<MenuSuperAdmin role={userDetails?.role} level={userDetails?.customLevel} />}
              placement="bottomRight"
              trigger={['click']}
              getPopupContainer={(trigger) => trigger}
              className="menu_super_admin"
            >
              <div className="link-settings" onClick={desactivateLink} style={{ cursor: 'pointer' }}>
                <i className="icon-lock" />
              </div>
            </Dropdown>
          )}
          {activeDepartment?.accountType !== 'RGPD' && (
            <NavLink className="link-settings menu_settings" activeClassName="is-active" to="/app/settings">
              <i className="icon-settings" />
            </NavLink>
          )}
        </nav>
      </div>
      <ModalPayingOption
        visible={modalPayingOptionVisible}
        onClose={() => setModalPayingOptionVisible(false)}
        setModalPayingOptionConfirmVisible={setModalPayingOptionConfirmVisible}
      />
      <ModalPayingOptionConfirm
        visible={modalPayingOptionConfirmVisible}
        onClose={() => setModalPayingOptionConfirmVisible(false)}
      />
      {autoPlanningSchedule && (
        <ModalAutoPlanningReady
          visible={autoPlanningModalVisible}
          onClose={() => setAutoPlanningModalVisible(false)}
          suggestedPlanningJson={autoPlanningSchedule}
        />
      )}
    </header>
  );
};

const HeaderStyled = styled(Header)`
  top: var(--v4-banner, 0px);
  left: 0;
  position: fixed;
  height: 50px;
  background: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  width: 100%;
  z-index: 999;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;

  nav {
    display: flex;

    > a,
    > .as-link {
      font-weight: 500;
      height: 30px;
      display: inline-flex;
      align-items: center;
      padding: 0 11px;
      color: ${Colors.blue};

      .department {
        padding-right: 14px;
        /* max-width: 110px;
        overflow: hidden;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis; */
      }

      &:hover {
        cursor: pointer;
      }

      &.is-active {
        background: ${Colors.green};
        color: white;
        border-radius: 2px;

        i,
        svg {
          color: white;
        }

        .ant-badge-count {
          background-color: white;
          color: ${Colors.green};
        }
      }

      i,
      svg {
        color: ${Colors.green};
        padding-right: 5px;
      }

      .ant-dropdown {
        top: 50px !important;

        .ant-dropdown-menu-item .a.is-active .ant-badge-count {
          background-color: ${colors.green};
          color: white;
        }
      }
    }

    .ant-dropdown-menu {
      .ant-dropdown-menu-item {
        a {
          display: flex;
          align-items: center;
          justify-content: space-between !important;
          .ant-badge-count {
            background-color: ${colors.green} !important;
            color: white;
          }
        }
      }
    }
  }

  .left {
    display: flex;
    align-items: center;
    justify-content: center;

    a.shyfter-logo {
      img {
        height: 22px;
      }
      img.logo-icon {
        display: none;
      }

      @media screen and (max-width: 768px) {
        img {
          display: none;
        }
        img.logo-icon {
          display: inline;
        }
      }
      &:after {
        content: '|';
        color: ${colors.greyLight};
        margin-right: 10px;
        margin-left: 10px;
      }
    }

    .select-section {
      min-width: 150px;
      max-width: 300px;
    }

    > nav {
      > a.menu_hours,
      > a.menu_payroll,
      > a.ant-dropdown-trigger {
        font-size: 13px;
        text-transform: uppercase;
        font-weight: normal;
        div {
          text-transform: none;
        }

        > span.text {
          @media screen and (max-width: 1100px) {
            display: none;
          }
        }

        .ant-dropdown-menu-item {
          padding: 2px 12px;
          justify-content: space-between;
          align-items: center;
          > a {
            align-items: center;
            justify-content: flex-start;
            display: flex;
            .ant-badge {
              margin-left: 20px;
            }
          }
          &:last-child {
            padding-bottom: 10px;
          }
        }

        .ant-dropdown-menu-item-group-title {
          color: ${colors.green};
          font-weight: bold;
          font-size: 12px;
        }
        .ant-dropdown-menu-item-group-list {
          padding-top: 10px;
          &:before {
            content: '';
            height: 1px;
            width: calc(100% - 20px);
            position: absolute;
            background-color: #c4c4c4;
            margin-top: -8px;
          }
        }
      }
    }
  }

  .right {
    .user {
      .ant-dropdown {
        top: 50px !important;
      }
    }
    .link-settings {
      background: none;
      padding: 0;
      font-size: 16px;
      > i,
      svg {
        color: ${Colors.grey};
      }
      &.is-active {
        > i,
        svg {
          color: ${Colors.green};
        }
      }
    }
  }

  .icon-bell-alt {
    color: ${colors.grey};
  }

  .icon-chat-empty {
    color: ${colors.grey};
  }

  .ant-dropdown-open {
    .icon-bell-alt {
      color: ${colors.blue};
    }
  }

  .link-only {
    font-size: 13px;
    text-transform: uppercase;
    font-weight: normal;
  }
`;

export default HeaderStyled;

function openNotification(payload: any, departmentId: string) {
  const { id, type, message = '', description = '', action = null } = payload;

  const link = payload.action_url || payload.link;

  if (type === 'REFRESH_DATA' || message === 'REFRESH_DATA') {
    return null;
  }

  switch (action) {
    case 'DOWNLOAD': {
      notification.open({
        key: id,
        message,
        description,
        type: 'success',
        btn: (
          <Button
            type="primary"
            size="small"
            onClick={() => {
              openReportDownload(link);
            }}
          >
            {i18n.t('GLOBAL.DOWNLOAD')}
          </Button>
        ),
      });
      return null;
    }
    case 'LINK': {
      notification.open({
        key: id,
        message,
        description,
        type: 'info',
        btn: (
          <a style={{ color: colors.green }} href={link}>
            {i18n.t('GLOBAL.GO_TO_PAGE')}
          </a>
        ),
      });
      return null;
    }
    default:
      notification.open({
        type: 'info',
        message,
        description,
      });
      return null;
  }
}
