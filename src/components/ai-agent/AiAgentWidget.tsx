import apiV3 from '@/api/v3';
import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import { useAuthState } from '@/hooks/use-auth-state';
import { Tooltip } from 'antd';
import { Crisp } from 'crisp-sdk-web';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import { useHistory } from 'react-router-dom';
import remarkGfm from 'remark-gfm';
import styled, { keyframes } from 'styled-components';
import { AI_AGENT_OPEN_EVENT } from './events';
import { ShyftieAnswer } from './ShyftieBlocks';
import { markWhatsNewSeen, sendWhatsNewReaction, WhatsNewRating, whatsNewLang } from './whatsnew';

// Garde-fou de navigation : Shyftie ne peut ouvrir QUE ces préfixes de routes internes
// (alignés avec la carte des routes du prompt backend, buildAppRouteGuide). Toute autre
// cible interne est ignorée pour éviter une navigation vers un chemin inventé ou hostile.
const ALLOWED_NAV_PREFIXES = [
  '/app/hours',
  '/app/clockings',
  '/app/team',
  '/app/documents',
  '/app/reports',
  '/app/smart-analytics',
  '/app/dashboard',
  '/app/conversations',
  '/app/settings',
];

const isAllowedInternalNav = (url: string): boolean =>
  // Chemin interne mono-slash (exclut "//host" = redirection externe déguisée).
  url.startsWith('/') && !url.startsWith('//') && ALLOWED_NAV_PREFIXES.some((p) => url === p || url.startsWith(`${p}/`));

type ChatMessage = {
  id: string;
  role: 'user' | 'agent';
  content: string;
  html?: string;
  timestamp: number;
  usageId?: number | null; // id de la ligne ai_usage (pour le feedback 👍/👎)
  feedback?: 'up' | 'down'; // avis déjà donné sur cette réponse
  feedbackReason?: FeedbackReason; // motif donné après un 👎
};

// Motifs proposés après un 👎 (mêmes valeurs que la validation backend).
const FEEDBACK_REASONS = ['wrong', 'incomplete', 'not_understood', 'other'] as const;
type FeedbackReason = typeof FEEDBACK_REASONS[number];

type HistoryItem = {
  id: string;
  question: string;
  answer: string;
  createdAt: number;
  sessionId: string;
  messages: ChatMessage[];
};

// Article "Quoi de neuf", miroité depuis Notion par whatsnew:sync côté back.
type WhatsNewArticle = {
  id: number;
  title: string;
  excerpt: string | null;
  body: string | null;
  topics: string[];
  topicLabels: string[];
  icon: string | null;
  coverUrl: string | null;
  publishedAt: string | null;
  notionUrl: string | null;
  // Avis de l'utilisateur courant, seul décompte que le back expose : les totaux restent
  // internes, un client n'a pas à savoir combien de personnes ont aimé une nouveauté.
  myRating: WhatsNewRating | null;
};

const formatArticleDate = (iso: string | null, language: string): string => {
  if (!iso) return '';
  // `new Date('2026-07-22')` est interprété en UTC : on force minuit local pour ne pas
  // afficher la veille dans les fuseaux à l'ouest de Greenwich.
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' });
};

const QUICK_ACTION_KEYS = [
  'AI_AGENT.QUICK_ACTIONS.LEAVE_THIS_WEEK',
  'AI_AGENT.QUICK_ACTIONS.LATE_LAST_WEEK',
  'AI_AGENT.QUICK_ACTIONS.TOTAL_COST_THIS_MONTH',
  'AI_AGENT.QUICK_ACTIONS.CREATE_OPEN_SHIFT',
];

const parseEventPayload = (data: string) => {
  try {
    return JSON.parse(data);
  } catch (error) {
    return data;
  }
};

const parseSseSegment = (segment: string): { eventName: string; dataPayload: string } => {
  const lines = segment.split('\n');
  const dataLines: string[] = [];
  let eventName: string | undefined;

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }
    if (trimmed.startsWith('event:')) {
      eventName = trimmed.replace(/^event:\s*/, '');
    } else if (trimmed.startsWith('data:')) {
      dataLines.push(trimmed.replace(/^data:\s*/, ''));
    }
  });

  return { eventName: eventName || 'message', dataPayload: dataLines.join('\n') };
};

const generateSessionId = (): string => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Sans point : le backend n'accepte que [A-Za-z0-9_-] (sinon 422 sur les vieux navigateurs).
  return `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

// Seules langues acceptées par le backend : 'en-US' ou 'de' y renvoyaient un 422.
const AGENT_LANGUAGES = ['fr', 'nl', 'en', 'es'];

const toAgentLanguage = (language?: string): string => {
  const code = (language || '').slice(0, 2).toLowerCase();
  return AGENT_LANGUAGES.includes(code) ? code : 'fr';
};

// Ancienne clé commune à tous les utilisateurs du navigateur : sur un poste partagé ou
// après une impersonation, chacun voyait les conversations des autres. Jamais relue.
// Shyftie answers through the V4 engine (same `ai-agent/*` contract and SSE events as V3's): it keeps an
// employee to their own data, follows each role's rights and Settings › IA, and computes durations on the
// server. The V3 engine now answers managers only (2026-11-27).
const SHYFTIE_API = { baseUrl: process.env.REACT_APP_API_URL_V4 };

const LEGACY_HISTORY_KEY = 'ai-agent-history';
const MAX_HISTORY_ENTRIES = 30;

const getHistoryStorageKey = (userId?: string | number | null, accountId?: string | null): string | null =>
  userId ? `ai-agent-history:${userId}:${accountId || 'none'}` : null;

const readHistory = (storageKey: string | null): HistoryItem[] => {
  if (!storageKey) return [];
  try {
    const cached = localStorage.getItem(storageKey);
    if (!cached) return [];
    const parsed = JSON.parse(cached);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((entry: Partial<HistoryItem>) => ({
      id: entry.id || `history-${Date.now()}`,
      question: entry.question || '',
      answer: entry.answer || '',
      createdAt: entry.createdAt || Date.now(),
      sessionId: entry.sessionId || '',
      messages: Array.isArray(entry.messages) ? (entry.messages as ChatMessage[]) : [],
    }));
  } catch (error) {
    return [];
  }
};

const AiAgentWidget: React.FC<{ aiEnabled?: boolean }> = ({ aiEnabled = true }) => {
  const { activeDepartment } = useAppState();
  const { userDetails } = useAuthState();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  // Historique rangé par utilisateur et par compte : il est rechargé depuis la bonne clé
  // dès que l'un ou l'autre change, et n'est jamais affiché sous la clé d'un autre.
  const historyStorageKey = getHistoryStorageKey(userDetails?.id, activeDepartment?.accountId);
  const [historyStore, setHistoryStore] = useState(() => ({
    key: historyStorageKey,
    items: readHistory(historyStorageKey),
  }));
  if (historyStore.key !== historyStorageKey) {
    setHistoryStore({ key: historyStorageKey, items: readHistory(historyStorageKey) });
  }
  const history = historyStore.key === historyStorageKey ? historyStore.items : [];
  const [statusMessage, setStatusMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Sans la feature IA, l'onglet Assistant est masqué : on ouvre sur "Centre d'aide".
  const [activeTab, setActiveTab] = useState<'assistant' | 'support' | 'help' | 'whatsnew'>(
    aiEnabled ? 'assistant' : 'help',
  );
  const [showHistory, setShowHistory] = useState(false);
  // Onglet Nouveautés : null = pas encore chargé (déclenche le fetch à l'ouverture).
  const [whatsNewArticles, setWhatsNewArticles] = useState<WhatsNewArticle[] | null>(null);
  const [whatsNewLoading, setWhatsNewLoading] = useState(false);
  const [whatsNewFailed, setWhatsNewFailed] = useState(false);
  // Incrémenté par le bouton Réessayer : c'est ce qui redéclenche l'effet de chargement,
  // puisque ses dépendances ne peuvent pas contenir l'état de la requête.
  const [whatsNewRetryToken, setWhatsNewRetryToken] = useState(0);
  const [openedArticle, setOpenedArticle] = useState<WhatsNewArticle | null>(null);
  // Avis par article, indexé par id. Un state à part et non un champ des articles :
  // la carte de la liste et l'article ouvert sont deux objets distincts, les garder
  // synchronisés à la main après chaque clic ferait deux endroits à corriger.
  const [whatsNewRatings, setWhatsNewRatings] = useState<Record<number, WhatsNewRating | null>>({});
  // Article dont le vote est en cours d'envoi : neutralise le double clic.
  const [ratingPendingId, setRatingPendingId] = useState<number | null>(null);
  const whatsNewLangRef = useRef<string | null>(null);
  const whatsNewRequestRef = useRef<string | null>(null);
  const whatsNewBodyRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const chatBodyRef = useRef<HTMLDivElement>(null);
  const activeAnswerIdRef = useRef<string | null>(null);
  const pendingQuestionRef = useRef<string>('');
  const latestAnswerRef = useRef<string>('');
  const streamAbortControllerRef = useRef<AbortController | null>(null);
  // Passe à true sur 'done' ou 'error' : un flux qui se ferme sans l'un des deux a été coupé.
  const streamSettledRef = useRef(false);
  // Bulles de la dernière tentative, retirées quand l'utilisateur la relance.
  const lastAttemptRef = useRef<{ question: string; userMessageId: string; answerId: string } | null>(null);
  const [retryQuestion, setRetryQuestion] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const conversationSnapshotRef = useRef<ChatMessage[]>([]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const routerHistory = useHistory();

  const {
    t,
    i18n: { language },
  } = useTranslation();

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  useEffect(() => {
    conversationSnapshotRef.current = messages;
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_HISTORY_KEY);
    } catch (error) {
      // Stockage indisponible (mode privé) : rien à nettoyer.
    }
  }, []);

  useEffect(() => {
    if (!historyStore.key) return;
    try {
      localStorage.setItem(historyStore.key, JSON.stringify(historyStore.items.slice(0, MAX_HISTORY_ENTRIES)));
    } catch (error) {
      // Quota dépassé ou stockage indisponible (mode privé) : l'historique reste
      // en mémoire pour la session, on ignore silencieusement l'échec de persistance.
      // eslint-disable-next-line no-console
      console.warn('AI Agent history persist skipped', error);
    }
  }, [historyStore]);

  useEffect(() => {
    if (!isOpen) return;
    if (!chatBodyRef.current) return;

    chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
  }, [messages, statusMessage, isOpen]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Les articles ne sont chargés qu'à la première ouverture de l'onglet Nouveautés,
  // puis gardés en mémoire pour la session : c'est du contenu qui bouge une fois par jour.
  // La langue chargée est mémorisée, car les articles sont traduits côté Notion et un
  // changement de langue doit donc relancer la requête.
  //
  // Les dépendances ne contiennent NI whatsNewLoading NI whatsNewArticles : les y mettre
  // relançait l'effet dès la mise en attente, et le cleanup annulait alors la requête
  // qu'il venait de lancer (l'onglet restait bloqué sur "Chargement"). La garde contre
  // les appels en double passe donc par un ref, pas par le state.
  useEffect(() => {
    if (!isOpen || activeTab !== 'whatsnew') return;

    const lang = whatsNewLang(language);
    if (whatsNewLangRef.current === lang || whatsNewRequestRef.current === lang) return;

    whatsNewRequestRef.current = lang;
    setWhatsNewLoading(true);
    setWhatsNewFailed(false);

    apiV3<{ lang: string; articles: WhatsNewArticle[] }>(`v3/whatsnew/articles?locale=${lang}`)
      .then(({ response }) => {
        if (!mountedRef.current) return;
        const articles = Array.isArray(response?.articles) ? response.articles : [];
        whatsNewLangRef.current = lang;
        setOpenedArticle(null);
        setWhatsNewArticles(articles);
        // Les pouces doivent rouvrir dans l'état voté, y compris depuis un autre navigateur :
        // l'avis vient du serveur, pas du localStorage.
        setWhatsNewRatings(
          articles.reduce<Record<number, WhatsNewRating | null>>((acc, article) => {
            acc[article.id] = article.myRating ?? null;

            return acc;
          }, {}),
        );
      })
      .catch(() => {
        if (!mountedRef.current) return;
        setWhatsNewFailed(true);
      })
      .finally(() => {
        whatsNewRequestRef.current = null;
        if (!mountedRef.current) return;
        setWhatsNewLoading(false);
      });
  }, [isOpen, activeTab, language, whatsNewRetryToken]);

  // Consulter l'onglet marque les nouveautés comme lues et éteint le badge du header.
  // La liste est triée du plus récent au plus ancien, donc le premier article porte la
  // date de référence.
  useEffect(() => {
    if (activeTab !== 'whatsnew' || !whatsNewArticles || whatsNewArticles.length === 0) return;

    markWhatsNewSeen(whatsNewArticles[0].publishedAt);
  }, [activeTab, whatsNewArticles]);

  // Liste et article partagent le même conteneur scrollable : sans ça, ouvrir un article
  // depuis le bas d'une longue liste le fait apparaître au milieu du texte.
  useEffect(() => {
    if (activeTab !== 'whatsnew' || !whatsNewBodyRef.current) return;

    whatsNewBodyRef.current.scrollTop = 0;
  }, [openedArticle, activeTab]);

  useEffect(() => {
    return () => {
      if (streamAbortControllerRef.current) {
        streamAbortControllerRef.current.abort();
        streamAbortControllerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handleOpenEvent = (event: Event) => {
      handleOpen();

      // L'appelant peut imposer l'onglet (cf. openAiAgent) : le badge des nouveautés
      // ouvre directement sur Nouveautés. L'Assistant n'est ouvert que s'il est affiché.
      const tab = (event as CustomEvent<{ tab?: string } | undefined>).detail?.tab;

      if ((tab === 'assistant' && aiEnabled) || tab === 'support' || tab === 'help' || tab === 'whatsnew') {
        setOpenedArticle(null);
        setActiveTab(tab);
      }
    };
    const handleKeydown = (event: KeyboardEvent) => {
      // ⌘K / Ctrl+K reste réservé à la recherche globale de l'app (CommandsModal).
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener(AI_AGENT_OPEN_EVENT, handleOpenEvent);
    window.addEventListener('keydown', handleKeydown);

    return () => {
      window.removeEventListener(AI_AGENT_OPEN_EVENT, handleOpenEvent);
      window.removeEventListener('keydown', handleKeydown);
    };
    // Réabonné quand l'Assistant apparaît ou disparaît (features chargées après le montage) :
    // sinon l'ouverture garderait la valeur du montage. handleOpen, déclaré plus bas, ne dépend
    // que d'aiEnabled.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiEnabled]);

  const closeStream = useCallback(() => {
    if (streamAbortControllerRef.current) {
      streamAbortControllerRef.current.abort();
      streamAbortControllerRef.current = null;
    }
  }, []);

  const handleClose = () => {
    closeStream();
    setIsOpen(false);
    setIsExpanded(false);
    setStatusMessage('');
    setErrorMessage(null);
    setLoading(false);
  };

  const handleOpen = useCallback(() => {
    setIsOpen(true);
    setIsExpanded(false);
    setActiveTab(aiEnabled ? 'assistant' : 'help');
  }, [aiEnabled]);

  // Les features arrivent après le montage : un Assistant ouvert qui disparaît laisse la place
  // au Centre d'aide plutôt qu'à un onglet masqué.
  useEffect(() => {
    if (!aiEnabled && activeTab === 'assistant') {
      setActiveTab('help');
    }
  }, [aiEnabled, activeTab]);

  const startNewConversation = useCallback(() => {
    closeStream();
    sessionIdRef.current = null;
    setSessionId(null);
    setMessages([]);
    conversationSnapshotRef.current = [];
    pendingQuestionRef.current = '';
    latestAnswerRef.current = '';
    setQuestion('');
    setStatusMessage('');
    setErrorMessage(null);
    setLoading(false);
    setActiveTab(aiEnabled ? 'assistant' : 'help');
    setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
  }, [closeStream, aiEnabled]);

  // Autre utilisateur (impersonation) ou autre compte : la conversation affichée ne lui
  // appartient pas, et sa session est liée à un autre contexte côté backend.
  const previousHistoryKeyRef = useRef(historyStorageKey);
  useEffect(() => {
    if (previousHistoryKeyRef.current === historyStorageKey) return;
    previousHistoryKeyRef.current = historyStorageKey;
    startNewConversation();
  }, [historyStorageKey, startNewConversation]);

  const toggleExpand = () => {
    setIsExpanded((prev) => !prev);
  };

  const handleHistorySelect = (entry: HistoryItem) => {
    const conversation: ChatMessage[] = entry.messages?.length
      ? entry.messages
      : [
          { id: `${entry.id}-user`, role: 'user', content: entry.question, timestamp: entry.createdAt },
          { id: `${entry.id}-agent`, role: 'agent', content: entry.answer, timestamp: entry.createdAt + 1 },
        ];
    setSessionId(entry.sessionId);
    sessionIdRef.current = entry.sessionId;
    setMessages(conversation.map((m) => ({ ...m })));
    setShowHistory(false);
    setActiveTab('assistant');
    setStatusMessage('');
    setErrorMessage(null);
    setLoading(false);
    setQuestion('');
    pendingQuestionRef.current = '';
    latestAnswerRef.current = '';
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const updateAgentHtml = useCallback((html: string) => {
    setMessages((prev) =>
      prev.map((message) => (message.id === activeAnswerIdRef.current ? { ...message, html } : message)),
    );
  }, []);

  const appendAgentChunk = useCallback((chunk: string) => {
    setMessages((prev) =>
      prev.map((message) => {
        if (message.id === activeAnswerIdRef.current) {
          const newContent = `${message.content || ''}${chunk}`;
          latestAnswerRef.current = newContent;
          return { ...message, content: newContent };
        }
        return message;
      }),
    );
  }, []);

  const finalizeHistoryEntry = useCallback((snapshotSessionId?: string) => {
    if (!pendingQuestionRef.current || !latestAnswerRef.current || !snapshotSessionId) return;
    const conversationSnapshot = conversationSnapshotRef.current.map((message) => ({ ...message }));
    const entry: HistoryItem = {
      id: `history-${Date.now()}`,
      question: pendingQuestionRef.current,
      answer: latestAnswerRef.current,
      createdAt: Date.now(),
      sessionId: snapshotSessionId,
      messages: conversationSnapshot,
    };
    setHistoryStore((store) => ({ ...store, items: [entry, ...store.items] }));
    pendingQuestionRef.current = '';
    latestAnswerRef.current = '';
    setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
  }, []);

  const getOrCreateSessionId = useCallback(() => {
    if (sessionIdRef.current) {
      return sessionIdRef.current;
    }
    const newSessionId = generateSessionId();
    sessionIdRef.current = newSessionId;
    setSessionId(newSessionId);
    return newSessionId;
  }, [setSessionId]);

  const handleSseEvent = useCallback(
    (eventName: string, payload: string) => {
      const data = parseEventPayload(payload);

      switch (eventName) {
        case 'status':
          if (typeof data === 'string') {
            setStatusMessage(data);
          }
          break;
        case 'answer':
          if (typeof data === 'string') {
            appendAgentChunk(data);
          } else if (data && typeof data === 'object') {
            const payloadObject = data as { text?: string; html?: string };
            if (typeof payloadObject.text === 'string') {
              appendAgentChunk(payloadObject.text);
            }
            if (typeof payloadObject.html === 'string') {
              updateAgentHtml(payloadObject.html);
            }
          }
          break;
        case 'done': {
          streamSettledRef.current = true;
          let resolvedSessionId = sessionIdRef.current;
          if (data && typeof data === 'object' && (data as { session_id?: string }).session_id) {
            resolvedSessionId = (data as { session_id: string }).session_id;
            setSessionId(resolvedSessionId);
          }
          // Lier la réponse à sa ligne ai_usage pour permettre le feedback 👍/👎.
          const usageId =
            data && typeof data === 'object' ? (data as { usage_id?: number | null }).usage_id ?? null : null;
          if (usageId && activeAnswerIdRef.current) {
            const answerId = activeAnswerIdRef.current;
            setMessages((prev) => prev.map((m) => (m.id === answerId ? { ...m, usageId } : m)));
          }
          finalizeHistoryEntry(resolvedSessionId || undefined);
          setStatusMessage('');
          setLoading(false);
          break;
        }
        case 'error':
          streamSettledRef.current = true;
          setStatusMessage('');
          setLoading(false);
          setErrorMessage(typeof data === 'string' ? data : t('AI_AGENT.ERRORS.GENERIC'));
          setRetryQuestion(lastAttemptRef.current?.question ?? null);
          break;
        default:
          break;
      }
    },
    [appendAgentChunk, finalizeHistoryEntry, setSessionId, updateAgentHtml, t],
  );

  const processSseStream = useCallback(
    async (stream: ReadableStream<Uint8Array>, onActivity?: () => void) => {
      const reader = stream.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (value) {
          onActivity?.();
          buffer += decoder.decode(value, { stream: true });
          buffer = buffer.replace(/\r/g, '\n');

          let separatorIndex = buffer.indexOf('\n\n');
          while (separatorIndex !== -1) {
            const segment = buffer.slice(0, separatorIndex);
            buffer = buffer.slice(separatorIndex + 2);
            const { eventName, dataPayload } = parseSseSegment(segment);
            if (dataPayload) {
              handleSseEvent(eventName, dataPayload);
            }
            separatorIndex = buffer.indexOf('\n\n');
          }
        }

        if (done) {
          const remaining = decoder.decode();
          if (remaining) {
            buffer += remaining;
            buffer = buffer.replace(/\r/g, '\n');
          }
          if (buffer.length) {
            const { eventName, dataPayload } = parseSseSegment(buffer);
            if (dataPayload) {
              handleSseEvent(eventName, dataPayload);
            }
          }
          break;
        }
      }
    },
    [handleSseEvent],
  );

  const sendQuestion = async (value?: string) => {
    const finalQuestion = (value ?? question).trim();
    if (!finalQuestion || loading) return;
    if (!activeDepartment?.id) return;

    setActiveTab('assistant');
    const sessionToUse = getOrCreateSessionId();

    const answerId = `agent-${Date.now()}`;
    const userMessageId = `user-${Date.now()}`;
    activeAnswerIdRef.current = answerId;
    lastAttemptRef.current = { question: finalQuestion, userMessageId, answerId };
    streamSettledRef.current = false;
    pendingQuestionRef.current = finalQuestion;
    latestAnswerRef.current = '';
    setErrorMessage(null);
    setRetryQuestion(null);
    setStatusMessage(t('AI_AGENT.STATUS.CONNECTING'));
    setMessages((prev) => [
      ...prev,
      {
        id: userMessageId,
        role: 'user',
        content: finalQuestion,
        timestamp: Date.now(),
      },
      {
        id: answerId,
        role: 'agent',
        content: '',
        html: '',
        timestamp: Date.now(),
      },
    ]);
    setQuestion('');
    setLoading(true);
    closeStream();

    const payload = {
      question: finalQuestion,
      department_id: activeDepartment.id,
      provider: 'auto',
      session_id: sessionToUse,
      language: toAgentLanguage(language),
    };

    const controller = new AbortController();
    streamAbortControllerRef.current = controller;

    // Watchdog anti-blocage : si aucune donnée n'arrive pendant INACTIVITY_MS
    // (connexion perdue, backend figé), on coupe le flux et on affiche une erreur
    // au lieu de laisser le spinner tourner indéfiniment.
    const INACTIVITY_MS = 45000;
    let timedOut = false;
    let watchdog: ReturnType<typeof setTimeout> | null = null;
    const clearWatchdog = () => {
      if (watchdog) {
        clearTimeout(watchdog);
        watchdog = null;
      }
    };
    const resetWatchdog = () => {
      clearWatchdog();
      watchdog = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, INACTIVITY_MS);
    };
    resetWatchdog();

    try {
      const { rawResponse } = await apiV3<ReadableStream<Uint8Array> | null>('ai-agent/ask-stream', {
        ...SHYFTIE_API,
        method: 'POST',
        body: JSON.stringify(payload),
        headers: {
          // V4 refuse (406) une requête qui ne demande pas de JSON : ses erreurs sont en JSON,
          // la réponse en SSE. L'app V4 envoie le même en-tête.
          Accept: 'application/json, text/event-stream',
        },
        responseType: 'stream',
        signal: controller.signal,
      });

      if (!rawResponse?.body) {
        throw new Error(t('AI_AGENT.ERRORS.STREAM_UNAVAILABLE'));
      }

      await processSseStream(rawResponse.body, resetWatchdog);

      if (!streamSettledRef.current) {
        // Flux fermé sans 'done' ni 'error' (processus backend coupé, proxy) : sans ce
        // contrôle, le chargement et la saisie désactivée restaient affichés indéfiniment.
        setStatusMessage('');
        setLoading(false);
        setErrorMessage(t('AI_AGENT.ERRORS.INTERRUPTED'));
        setRetryQuestion(finalQuestion);
      }
    } catch (error: any) {
      if (error?.name === 'AbortError' && !timedOut) {
        // Abort volontaire (fermeture, nouvelle question, navigation) : pas d'erreur.
        return;
      }
      // eslint-disable-next-line no-console
      console.error('AI Agent stream error', error);
      setStatusMessage('');
      setLoading(false);
      setErrorMessage(
        timedOut ? t('AI_AGENT.ERRORS.TIMEOUT') : t('AI_AGENT.ERRORS.GENERIC_WITH_RETRY'),
      );
      setRetryQuestion(finalQuestion);
    } finally {
      clearWatchdog();
      if (streamAbortControllerRef.current === controller) {
        streamAbortControllerRef.current = null;
      }
    }
  };

  const retryLastQuestion = () => {
    if (!retryQuestion || loading) return;
    const attempt = lastAttemptRef.current;
    if (attempt) {
      // La tentative échouée est remplacée par la nouvelle, pas doublée.
      setMessages((prev) => prev.filter((m) => m.id !== attempt.userMessageId && m.id !== attempt.answerId));
    }
    sendQuestion(retryQuestion);
  };

  const sendFeedback = (message: ChatMessage, rating: 'up' | 'down') => {
    if (!message.usageId || message.feedback) {
      return;
    }
    setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, feedback: rating } : m)));
    apiV3('ai-agent/feedback', {
      ...SHYFTIE_API,
      method: 'POST',
      body: JSON.stringify({ usage_id: message.usageId, rating }),
    }).catch(() => {
      // Échec réseau : on annule l'affichage optimiste.
      setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, feedback: undefined } : m)));
    });
  };

  const sendFeedbackReason = (message: ChatMessage, reason: FeedbackReason) => {
    if (!message.usageId || message.feedback !== 'down' || message.feedbackReason) {
      return;
    }
    setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, feedbackReason: reason } : m)));
    apiV3('ai-agent/feedback', {
      ...SHYFTIE_API,
      method: 'POST',
      body: JSON.stringify({ usage_id: message.usageId, rating: 'down', reason }),
    }).catch(() => {
      setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, feedbackReason: undefined } : m)));
    });
  };

  const renderMessages = () => {
    // Seule la dernière réponse garde ses boutons d'action (confirm, clarification) actifs.
    const lastAgentMessageId = [...messages].reverse().find((m) => m.role === 'agent')?.id;
    return messages.map((message) => {
      // Placeholder assistant vide (réponse pas encore streamée) : ne rien afficher.
      if (message.role === 'agent' && !message.html && !message.content?.trim()) {
        return null;
      }
      return (
        <MessageBubble key={message.id} $role={message.role}>
          {message.role === 'agent' ? (
            <>
              <ShyftieAnswer
                content={message.content || ''}
                lang={language}
                interactive={message.id === lastAgentMessageId && !loading}
                onSend={(text) => sendQuestion(text)}
                onSupport={(summary) => openSupportChat(summary, message.usageId)}
                onNavigate={(navUrl) => {
                  if (/^https?:\/\//i.test(navUrl)) {
                    window.open(navUrl, '_blank', 'noopener,noreferrer');
                    return;
                  }
                  if (!isAllowedInternalNav(navUrl)) {
                    // eslint-disable-next-line no-console
                    console.warn('AI Agent navigation blocked (route not allowlisted)', navUrl);
                    return;
                  }
                  // On garde le drawer OUVERT après navigation pour préserver la conversation :
                  // la page change derrière le drawer, l'échange Shyftie reste accessible.
                  routerHistory.push(navUrl);
                }}
              />
              {message.usageId ? (
                <FeedbackRow>
                  <span>{message.feedback ? t('AI_AGENT.FEEDBACK.THANKS') : t('AI_AGENT.FEEDBACK.QUESTION')}</span>
                  <FeedbackButtons>
                    <FeedbackBtn
                      type="button"
                      $active={message.feedback === 'up'}
                      disabled={!!message.feedback}
                      onClick={() => sendFeedback(message, 'up')}
                      aria-label={t('AI_AGENT.FEEDBACK.UP')}
                    >
                      <Icon icon={['far', 'thumbs-up']} />
                    </FeedbackBtn>
                    <FeedbackBtn
                      type="button"
                      $active={message.feedback === 'down'}
                      disabled={!!message.feedback}
                      onClick={() => sendFeedback(message, 'down')}
                      aria-label={t('AI_AGENT.FEEDBACK.DOWN')}
                    >
                      <Icon icon={['far', 'thumbs-down']} />
                    </FeedbackBtn>
                  </FeedbackButtons>
                </FeedbackRow>
              ) : null}
              {message.usageId && message.feedback === 'down' && !message.feedbackReason ? (
                <ReasonRow>
                  <span>{t('AI_AGENT.FEEDBACK.REASON_QUESTION')}</span>
                  {FEEDBACK_REASONS.map((reason) => (
                    <ReasonChip key={reason} type="button" onClick={() => sendFeedbackReason(message, reason)}>
                      {t(`AI_AGENT.FEEDBACK.REASONS.${reason.toUpperCase()}`)}
                    </ReasonChip>
                  ))}
                </ReasonRow>
              ) : null}
            </>
          ) : (
            <p>{message.content}</p>
          )}
        </MessageBubble>
      );
    });
  };

  if (!isOpen) {
    return null;
  }

  const newConversationLabel = t('AI_AGENT.HEADER.NEW_CONVERSATION');
  const closeLabel = t('AI_AGENT.HEADER.CLOSE');
  const examples = QUICK_ACTION_KEYS.map((key) => t(key));

  const openCrisp = () => {
    handleClose();
    try {
      if (process.env.REACT_APP_CRISP_WEBSITE_ID) {
        Crisp.chat.show();
        Crisp.chat.open();
      }
    } catch {
      /* noop */
    }
  };

  // "Parler à l'équipe" : ouvre le chat et pré-remplit un résumé de la dernière
  // question de l'utilisateur (il relit et envoie).
  /**
   * Ouvre le chat support (Crisp) avec un message pré-rempli dans la langue de l'utilisateur :
   * sa dernière question et, depuis un bloc "handoff", le résumé écrit par Shyftie. L'agent
   * Crisp reçoit le contexte (compte, département, session Shyftie) dans la fiche du contact,
   * sans la réponse de Shyftie qui peut contenir des données de collaborateurs.
   */
  const openSupportChat = (summary?: string, usageId?: number | null) => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const question = lastUser ? lastUser.content.slice(0, 500) : '';
    const shortSummary = (summary || '').trim().slice(0, 300);
    const prefill = question
      ? t(shortSummary ? 'AI_AGENT.SUPPORT.PREFILL_WITH_SUMMARY' : 'AI_AGENT.SUPPORT.PREFILL', {
          question,
          summary: shortSummary,
        })
      : '';
    handleClose();
    try {
      if (process.env.REACT_APP_CRISP_WEBSITE_ID) {
        Crisp.session.setSegments(['shyftie'], false);
        Crisp.session.setData({
          shyftie_session: sessionIdRef.current || '',
          shyftie_department: activeDepartment?.id ? String(activeDepartment.id) : '',
          shyftie_account: activeDepartment?.accountId || '',
        });
        if (shortSummary) {
          Crisp.session.pushEvent('shyftie_handoff', { summary: shortSummary });
        }
        if (prefill) {
          // Le texte n'est pris qu'une fois la zone de saisie montée : écrit juste après
          // open(), il était perdu et le message pré-rempli n'apparaissait jamais.
          if (Crisp.chat.isChatOpened()) {
            Crisp.message.setMessageText(prefill);
          } else {
            Crisp.chat.onChatOpened(() => {
              Crisp.chat.offChatOpened();
              Crisp.message.setMessageText(prefill);
            });
          }
        }
        Crisp.chat.show();
        Crisp.chat.open();
      }
    } catch {
      /* noop */
    }
    // Comptage des passages vers l'équipe (control center) ; un échec ne bloque pas le chat.
    if (usageId) {
      apiV3('ai-agent/handoff', { ...SHYFTIE_API, method: 'POST', body: JSON.stringify({ usage_id: usageId }) }).catch(() => undefined);
    }
  };

  // Ouvre la recherche globale de l'app (le même écran que ⌘K / Ctrl+K).
  const openHelpSearch = () => {
    handleClose();
    setTimeout(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    }, 0);
  };

  const openWhatsNew = () => {
    const url =
      activeDepartment?.userLanguageCode === 'nl'
        ? 'https://www.notion.so/36736500a4644a618caa821f6300fdbf?v=35303b45190648b8ab170b077567c800&source=copy_link'
        : 'https://www.notion.so/shyfter/Quoi-de-neuf-sur-Shyfter-3d85b835f4444550b582a10e8325f585?source=copy_link';
    window.open(url, '_blank');
  };

  /**
   * Pose ou retire l'avis sur un article. Recliquer le pouce déjà actif annule le vote.
   *
   * Affichage optimiste : un pouce doit répondre au clic et non au réseau. En cas d'échec
   * (perte de connexion, ou throttle serveur atteint) on revient à l'état d'avant.
   */
  const toggleWhatsNewRating = (articleId: number, rating: WhatsNewRating) => {
    if (ratingPendingId !== null) {
      return;
    }

    const previous = whatsNewRatings[articleId] ?? null;
    const next = previous === rating ? null : rating;

    setWhatsNewRatings((prev) => ({ ...prev, [articleId]: next }));
    setRatingPendingId(articleId);

    sendWhatsNewReaction(articleId, next)
      .then((confirmed) => {
        if (!mountedRef.current) return;
        // On s'aligne sur la réponse et non sur `next` : deux onglets ouverts sur la même
        // nouveauté peuvent avoir voté entre-temps.
        setWhatsNewRatings((prev) => ({ ...prev, [articleId]: confirmed }));
      })
      .catch(() => {
        if (!mountedRef.current) return;
        setWhatsNewRatings((prev) => ({ ...prev, [articleId]: previous }));
      })
      .finally(() => {
        if (!mountedRef.current) return;
        setRatingPendingId(null);
      });
  };

  /**
   * Les deux pouces d'un article, partagés par la carte de la liste et le détail.
   *
   * Aucun décompte affiché : le back ne renvoie que l'avis de l'appelant.
   */
  const renderWhatsNewRating = (articleId: number) => {
    const rating = whatsNewRatings[articleId] ?? null;
    const busy = ratingPendingId !== null;

    return (
      <ReactionButtons>
        <Tooltip title={t('AI_AGENT.WHATS_NEW.LIKE')} placement="bottom">
          <ReactionBtn
            type="button"
            $active={rating === 'up'}
            disabled={busy}
            aria-pressed={rating === 'up'}
            aria-label={t('AI_AGENT.WHATS_NEW.LIKE')}
            onClick={(event) => {
              // La carte entière ouvre l'article : sans ça, voter l'ouvrirait aussi.
              event.stopPropagation();
              toggleWhatsNewRating(articleId, 'up');
            }}
          >
            <Icon icon={[rating === 'up' ? 'fas' : 'far', 'thumbs-up']} />
          </ReactionBtn>
        </Tooltip>
        <Tooltip title={t('AI_AGENT.WHATS_NEW.DISLIKE')} placement="bottom">
          <ReactionBtn
            type="button"
            $active={rating === 'down'}
            disabled={busy}
            aria-pressed={rating === 'down'}
            aria-label={t('AI_AGENT.WHATS_NEW.DISLIKE')}
            onClick={(event) => {
              event.stopPropagation();
              toggleWhatsNewRating(articleId, 'down');
            }}
          >
            <Icon icon={[rating === 'down' ? 'fas' : 'far', 'thumbs-down']} />
          </ReactionBtn>
        </Tooltip>
      </ReactionButtons>
    );
  };

  // Guard APRÈS tous les hooks (règles des hooks : appel inconditionnel dans le même
  // ordre à chaque render). Un return null placé plus haut changeait le nombre de hooks
  // quand le département devenait indisponible.
  if (!activeDepartment?.id) {
    return null;
  }

  return (
    <Drawer role="dialog" aria-label="Shyftie" $expanded={isExpanded}>
      <DrawerHeader>
        <HeaderLeft>
          <div>
            <DrawerTitle>{t('AI_AGENT.DRAWER.TITLE')}</DrawerTitle>
            <DrawerSubtitle>{t('AI_AGENT.DRAWER.SUBTITLE')}</DrawerSubtitle>
          </div>
        </HeaderLeft>
        <HeaderRight>
          <Tooltip title={t('AI_AGENT.HISTORY.RECENT')} placement="bottom">
            <HeaderIconButton
              onClick={() => {
                setActiveTab('assistant');
                setShowHistory((prev) => !prev);
              }}
              aria-label={t('AI_AGENT.HISTORY.RECENT')}
            >
              <Icon icon={['fas', 'clock-rotate-left']} />
            </HeaderIconButton>
          </Tooltip>
          <Tooltip title={newConversationLabel} placement="bottom">
            <HeaderIconButton
              onClick={() => {
                setShowHistory(false);
                startNewConversation();
              }}
              aria-label={newConversationLabel}
            >
              <Icon icon={['fas', 'plus']} />
            </HeaderIconButton>
          </Tooltip>
          <Tooltip
            title={isExpanded ? t('AI_AGENT.HEADER.COLLAPSE') : t('AI_AGENT.HEADER.EXPAND')}
            placement="bottom"
          >
            <HeaderIconButton onClick={toggleExpand} aria-label="resize">
              <Icon icon={['fas', isExpanded ? 'arrows-to-circle' : 'arrows-up-down-left-right']} />
            </HeaderIconButton>
          </Tooltip>
          <Tooltip title={closeLabel} placement="bottom">
            <HeaderIconButton onClick={handleClose} aria-label={closeLabel}>
              <Icon icon={['fas', 'xmark']} />
            </HeaderIconButton>
          </Tooltip>
        </HeaderRight>
      </DrawerHeader>

      <Tabs role="tablist">
        {aiEnabled && (
          <Tab $active={activeTab === 'assistant'} onClick={() => setActiveTab('assistant')}>
            {t('AI_AGENT.TABS.ASSISTANT')}
          </Tab>
        )}
        <Tab $active={activeTab === 'support'} onClick={() => setActiveTab('support')}>
          {t('AI_AGENT.TABS.SUPPORT')}
        </Tab>
        <Tab $active={activeTab === 'help'} onClick={() => setActiveTab('help')}>
          {t('AI_AGENT.TABS.HELP')}
        </Tab>
        <Tab
          $active={activeTab === 'whatsnew'}
          onClick={() => {
            // Recliquer sur l'onglet ramène toujours à la liste.
            setOpenedArticle(null);
            setActiveTab('whatsnew');
          }}
        >
          {t('AI_AGENT.TABS.WHATS_NEW')}
        </Tab>
      </Tabs>

      {activeTab === 'assistant' && (
        <>
          <ConversationPanel ref={chatBodyRef}>
            {showHistory ? (
              <History>
                <HistoryTitle>{t('AI_AGENT.HISTORY.RECENT')}</HistoryTitle>
                {history.length === 0 ? (
                  <HistoryEmpty>{t('AI_AGENT.HISTORY.EMPTY')}</HistoryEmpty>
                ) : (
                  history.slice(0, 5).map((entry) => (
                    <HistoryEntry key={entry.id} onClick={() => handleHistorySelect(entry)}>
                      <HistoryQ>{entry.question}</HistoryQ>
                      <HistoryDate>
                        {new Date(entry.createdAt).toLocaleString(language, { dateStyle: 'short', timeStyle: 'short' })}
                      </HistoryDate>
                    </HistoryEntry>
                  ))
                )}
              </History>
            ) : messages.length === 0 ? (
              <Welcome>
                <ContextBanner>
                  <Icon icon={['fas', 'eye']} />
                  <span>{t('AI_AGENT.EMPTY_STATE.TITLE', { name: userDetails?.firstname || '' })}</span>
                </ContextBanner>
                <WelcomeText>{t('AI_AGENT.EMPTY_STATE.DESCRIPTION')}</WelcomeText>
                {history.length > 0 ? (
                  <>
                    <SectionLabel>{t('AI_AGENT.EMPTY_STATE.RESUME_TITLE')}</SectionLabel>
                    <ExampleList>
                      {history.slice(0, 5).map((entry) => (
                        <ExampleItem key={entry.id} onClick={() => handleHistorySelect(entry)}>
                          {entry.question}
                        </ExampleItem>
                      ))}
                    </ExampleList>
                  </>
                ) : (
                  <ExampleList>
                    {examples.map((label, i) => (
                      <ExampleItem key={i} onClick={() => sendQuestion(label)}>
                        {label}
                      </ExampleItem>
                    ))}
                  </ExampleList>
                )}
                <HumanHint>
                  <Icon icon={['far', 'comment-dots']} />
                  <span>{t('AI_AGENT.EMPTY_STATE.HUMAN_HINT')}</span>
                </HumanHint>
              </Welcome>
            ) : (
              renderMessages()
            )}
            {statusMessage && (
              <StatusMessage>
                <span>{statusMessage.replace(/[.…]+\s*$/, '')}</span>
                <TypingDots aria-hidden="true">
                  <Dot />
                  <Dot />
                  <Dot />
                </TypingDots>
              </StatusMessage>
            )}
            {errorMessage && (
              <ErrorMessage>
                <span>{errorMessage}</span>
                {retryQuestion && !loading && (
                  <RetryButton type="button" onClick={retryLastQuestion}>
                    <Icon icon={['fas', 'arrows-rotate']} /> {t('AI_AGENT.ERRORS.RETRY')}
                  </RetryButton>
                )}
              </ErrorMessage>
            )}
          </ConversationPanel>

          <Composer>
            <ComposerBox>
              <textarea
                ref={inputRef}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder={t('AI_AGENT.INPUT.PLACEHOLDER')}
                disabled={loading}
                rows={1}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    sendQuestion();
                  }
                }}
              />
              <SendButton
                type="button"
                disabled={loading || !question.trim()}
                onClick={() => sendQuestion()}
                aria-label={t('AI_AGENT.INPUT.SEND')}
              >
                <Icon icon={['fas', 'arrow-up']} />
              </SendButton>
            </ComposerBox>
            <TrustLine>{t('AI_AGENT.TRUST_LINE')}</TrustLine>
          </Composer>
        </>
      )}

      {activeTab === 'support' && (
        <SidePanelBody>
          <NeutralCard>
            <Icon icon={['far', 'comment-dots']} />
            <div>
              <strong>{t('AI_AGENT.SUPPORT.CARD_TITLE')}</strong>
              <p>{t('AI_AGENT.SUPPORT.CARD_TEXT_1')}</p>
              <p>{t('AI_AGENT.SUPPORT.CARD_TEXT_2')}</p>
            </div>
          </NeutralCard>
          <PrimaryButton type="button" onClick={openCrisp}>
            <Icon icon={['far', 'comment-dots']} /> {t('AI_AGENT.SUPPORT.OPEN_CHAT')}
          </PrimaryButton>
        </SidePanelBody>
      )}

      {activeTab === 'help' && (
        <SidePanelBody>
          <NeutralCard>
            <Icon icon={['far', 'circle-question']} />
            <div>
              <strong>{t('AI_AGENT.HELP.SEARCH_TITLE')}</strong>
              <p>{t('AI_AGENT.HELP.SEARCH_TEXT')}</p>
            </div>
          </NeutralCard>
          <PrimaryButton type="button" onClick={openHelpSearch}>
            <Icon icon={['fas', 'magnifying-glass']} /> {t('AI_AGENT.HELP.OPEN_SEARCH')}
          </PrimaryButton>
          <NeutralCard>
            <Icon icon={['fas', 'arrow-up-right-from-square']} />
            <div>
              <strong>{t('AI_AGENT.HELP.CENTER_TITLE')}</strong>
              <p>{t('AI_AGENT.HELP.CENTER_TEXT')}</p>
            </div>
          </NeutralCard>
          <PrimaryButton
            as="a"
            href={`https://help.shyfter.com/${['fr', 'nl', 'en', 'es'].includes(language) ? language : 'fr'}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon icon={['fas', 'arrow-up-right-from-square']} /> {t('AI_AGENT.HELP.OPEN_CENTER')}
          </PrimaryButton>
        </SidePanelBody>
      )}

      {activeTab === 'whatsnew' && (
        <SidePanelBody ref={whatsNewBodyRef}>
          {whatsNewLoading && <MutedNote>{t('AI_AGENT.WHATS_NEW.LOADING')}</MutedNote>}

          {!whatsNewLoading && whatsNewFailed && (
            <>
              <NeutralCard>
                <Icon icon={['fas', 'triangle-exclamation']} />
                <div>
                  <strong>{t('AI_AGENT.WHATS_NEW.ERROR_TITLE')}</strong>
                  <p>{t('AI_AGENT.WHATS_NEW.ERROR_TEXT')}</p>
                </div>
              </NeutralCard>
              <PrimaryButton
                type="button"
                onClick={() => {
                  // Oublier la langue chargée est ce qui autorise l'effet à relancer.
                  whatsNewLangRef.current = null;
                  setWhatsNewFailed(false);
                  setWhatsNewArticles(null);
                  setWhatsNewRetryToken((token) => token + 1);
                }}
              >
                <Icon icon={['fas', 'arrows-rotate']} /> {t('AI_AGENT.WHATS_NEW.RETRY')}
              </PrimaryButton>
            </>
          )}

          {!whatsNewLoading && !whatsNewFailed && openedArticle && (
            <>
              <BackButton type="button" onClick={() => setOpenedArticle(null)}>
                <Icon icon={['fas', 'arrow-left']} /> {t('AI_AGENT.WHATS_NEW.BACK')}
              </BackButton>
              <ArticleHeadRow>
                <ArticleDate>{formatArticleDate(openedArticle.publishedAt, language)}</ArticleDate>
                {renderWhatsNewRating(openedArticle.id)}
              </ArticleHeadRow>
              <ArticleTitle>
                {openedArticle.icon ? <ArticleTitleIcon aria-hidden="true">{openedArticle.icon}</ArticleTitleIcon> : null}
                {openedArticle.title}
              </ArticleTitle>
              {openedArticle.topicLabels && openedArticle.topicLabels.length > 0 && (
                <TopicRow>
                  {openedArticle.topicLabels.map((label) => (
                    <TopicBadge key={label}>{label}</TopicBadge>
                  ))}
                </TopicRow>
              )}
              {/* Le corps porte déjà ses images, couverture incluse : rien à afficher en plus. */}
              <ArticleProse>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {openedArticle.body || openedArticle.excerpt || ''}
                </ReactMarkdown>
              </ArticleProse>
            </>
          )}

          {!whatsNewLoading && !whatsNewFailed && !openedArticle && (
            <>
              {whatsNewArticles && whatsNewArticles.length === 0 && (
                <NeutralCard>
                  <Icon icon={['far', 'star']} />
                  <div>
                    <strong>{t('AI_AGENT.WHATS_NEW.CARD_TITLE')}</strong>
                    <p>{t('AI_AGENT.WHATS_NEW.EMPTY')}</p>
                  </div>
                </NeutralCard>
              )}

              {whatsNewArticles?.map((article) => (
                // role="button" et non un vrai <button> : la carte porte désormais les deux
                // pouces, et imbriquer un bouton dans un bouton est du HTML invalide que les
                // navigateurs réparent en cassant la mise en page.
                <ArticleCard
                  key={article.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setOpenedArticle(article)}
                  onKeyDown={(event) => {
                    // Le keydown remonte depuis les pouces : sans ce test, valider un vote
                    // au clavier ouvrirait aussi l'article. Le clic est déjà arrêté à la
                    // source, mais stopPropagation ne couvre pas les touches.
                    if (event.target !== event.currentTarget) return;
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    // Espace sur un div défile la page : c'est au bouton natif qu'on se
                    // substitue, donc on reprend son comportement à la main.
                    event.preventDefault();
                    setOpenedArticle(article);
                  }}
                >
                  <ArticleCardIcon aria-hidden="true">{article.icon || '✨'}</ArticleCardIcon>
                  <ArticleCardMain>
                    <ArticleCardDate>{formatArticleDate(article.publishedAt, language)}</ArticleCardDate>
                    <ArticleCardTitle>{article.title}</ArticleCardTitle>
                    {article.excerpt ? <ArticleCardExcerpt>{article.excerpt}</ArticleCardExcerpt> : null}
                    <ArticleCardActions>{renderWhatsNewRating(article.id)}</ArticleCardActions>
                  </ArticleCardMain>
                  <Icon icon={['fas', 'chevron-right']} />
                </ArticleCard>
              ))}

              {whatsNewArticles && whatsNewArticles.length > 0 && (
                <ArchiveLink type="button" onClick={openWhatsNew}>
                  <Icon icon={['fas', 'arrow-up-right-from-square']} /> {t('AI_AGENT.WHATS_NEW.OPEN')}
                </ArchiveLink>
              )}
            </>
          )}
        </SidePanelBody>
      )}
    </Drawer>
  );
};

export default AiAgentWidget;

/* ============================================================
   Shyfter design system tokens (from colors_and_type.css 2026)
   ============================================================ */
const Drawer = styled.div<{ $expanded: boolean }>`
  --accent: #22ef84;
  --accent-hover: #1ad876;
  --accent-press: #14b663;
  --shy-green-dark: #00a651;
  --shy-green-dark-hover: #008a44;
  --shy-green-light: #ecfff6;
  --shy-green-light-2: #d6fbe8;
  --fg-1: #1f2c3d;
  --fg-2: #51657a;
  --fg-3: #98a2b3;
  --border-1: #eaecf0;
  --border-2: #cfd6df;
  --grey-50: #f9fafb;
  --grey-100: #f2f4f7;
  --status-red: #e0413f;
  /* Le jaune du design system (colors.ts "orange"/"orangeLight") : assez doré pour rester
     lisible sur blanc, là où un jaune primaire passerait inaperçu. */
  --shy-yellow: #ff9d0b;
  --shy-yellow-light: #ffe2b6;
  --shy-yellow-hover: #fff4e3;

  position: fixed;
  top: 0;
  right: 0;
  height: 100vh;
  width: ${(props) => (props.$expanded ? '100vw' : '550px')};
  max-width: 100vw;
  background: #fff;
  border-left: 1px solid var(--border-1);
  box-shadow: -12px 0 32px rgba(31, 44, 61, 0.1);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  color: var(--fg-1);
  animation: ${keyframes`from { transform: translateX(24px); opacity: 0; } to { transform: translateX(0); opacity: 1; }`}
    200ms ease-out;

  * {
    box-sizing: border-box;
  }
`;

const DrawerHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-1);
  flex-shrink: 0;
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
`;

const DrawerTitle = styled.div`
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--fg-1);
`;

const DrawerSubtitle = styled.div`
  font-size: 11.5px;
  font-weight: 300;
  color: var(--fg-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 220px;
`;

const HeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const HeaderIconButton = styled.button`
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: var(--fg-2);
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  transition: background 150ms ease, color 150ms ease;

  &:hover {
    background: var(--grey-50);
    color: var(--fg-1);
  }
`;

const Tabs = styled.div`
  display: flex;
  gap: 3px;
  margin: 10px 16px 4px;
  padding: 3px;
  background: var(--grey-100);
  border-radius: 9px;
  flex-shrink: 0;
`;

const Tab = styled.button<{ $active: boolean }>`
  flex: 1;
  min-width: 0;
  border: none;
  cursor: pointer;
  padding: 7px 6px;
  border-radius: 6px;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background 150ms ease, color 150ms ease, box-shadow 150ms ease;
  background: ${(props) => (props.$active ? '#fff' : 'transparent')};
  color: ${(props) => (props.$active ? 'var(--fg-1)' : 'var(--fg-2)')};
  font-weight: ${(props) => (props.$active ? 600 : 400)};
  box-shadow: ${(props) => (props.$active ? '0 1px 2px rgba(31, 44, 61, 0.08)' : 'none')};

  &:hover {
    color: var(--fg-1);
  }
`;

const ConversationPanel = styled.div`
  flex: 1;
  padding: 16px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const messageIn = keyframes`
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
`;

const Welcome = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const ContextBanner = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 11px;
  border-radius: 8px;
  background: var(--shy-green-light);
  color: var(--fg-1);
  font-size: 12px;
  font-weight: 300;

  svg {
    color: var(--shy-green-dark);
  }
`;

const WelcomeText = styled.p`
  margin: 0;
  font-size: 13px;
  font-weight: 300;
  line-height: 1.6;
  color: var(--fg-2);
`;

const SectionLabel = styled.div`
  font-size: 12px;
  font-weight: 600;
  color: var(--fg-2);
  margin: 2px 0 6px;
`;

const ExampleList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const ExampleItem = styled.button`
  text-align: left;
  padding: 9px 11px;
  border: 1px solid var(--border-1);
  border-radius: 8px;
  background: #fff;
  font-size: 12.5px;
  font-weight: 300;
  color: var(--fg-1);
  cursor: pointer;
  transition: background 150ms ease;

  &:hover {
    background: var(--grey-50);
  }
`;

const HumanHint = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--grey-50);
  border: 1px solid var(--border-1);
  font-size: 12.5px;
  font-weight: 300;
  color: var(--fg-2);

  svg {
    margin-top: 2px;
    color: var(--fg-2);
  }
`;

const History = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const HistoryTitle = styled.div`
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--fg-3);
  margin-bottom: 2px;
`;

const HistoryEmpty = styled.div`
  padding: 12px;
  border-radius: 8px;
  background: var(--grey-50);
  border: 1px solid var(--border-1);
  font-size: 12.5px;
  font-weight: 300;
  color: var(--fg-2);
`;

const HistoryEntry = styled.button`
  text-align: left;
  padding: 10px 12px;
  border: 1px solid var(--border-1);
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  transition: background 150ms ease;

  &:hover {
    background: var(--grey-50);
  }
`;

const HistoryQ = styled.div`
  font-size: 12.5px;
  font-weight: 600;
  color: var(--fg-1);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const HistoryDate = styled.div`
  font-size: 11px;
  font-weight: 300;
  color: var(--fg-3);
  margin-top: 2px;
`;

const MessageBubble = styled.div<{ $role: 'user' | 'agent' }>`
  animation: ${messageIn} 250ms ease-out;
  align-self: ${(props) => (props.$role === 'user' ? 'flex-end' : 'flex-start')};
  max-width: ${(props) => (props.$role === 'user' ? '300px' : '100%')};
  padding: ${(props) => (props.$role === 'user' ? '10px 14px' : '0')};
  border-radius: ${(props) => (props.$role === 'user' ? '14px 14px 4px 14px' : '0')};
  background: ${(props) => (props.$role === 'user' ? 'var(--grey-100)' : 'transparent')};
  color: var(--fg-1);
  font-size: 13px;
  font-weight: 300;
  line-height: 1.5;

  p {
    margin: 0;
    white-space: pre-wrap;
  }
`;

const FeedbackRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--border-1);
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-3);
`;

const ReasonRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--fg-2);
`;

const ReasonChip = styled.button`
  padding: 3px 10px;
  border: 1px solid var(--border-1);
  border-radius: 999px;
  background: #fff;
  color: var(--fg-2);
  font-size: 12px;
  cursor: pointer;

  &:hover {
    background: var(--grey-50);
  }
`;

const FeedbackButtons = styled.div`
  display: flex;
  gap: 4px;
  flex-shrink: 0;
`;

const FeedbackBtn = styled.button<{ $active?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 7px;
  background: ${(p) => (p.$active ? 'var(--shy-green-light, #ecfff6)' : 'transparent')};
  color: ${(p) => (p.$active ? 'var(--shy-green-dark, #00a651)' : 'var(--fg-3)')};
  cursor: ${(p) => (p.disabled ? 'default' : 'pointer')};
  transition: background 150ms ease, color 150ms ease;

  &:hover:not(:disabled) {
    background: var(--grey-100);
    color: var(--fg-1);
  }
`;

const StatusMessage = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--grey-50);
  border: 1px solid var(--border-1);
  color: var(--fg-2);
  font-size: 12.5px;
  font-weight: 300;
  align-self: flex-start;
`;

const typingBounce = keyframes`
  0%, 80%, 100% { opacity: 0.3; transform: translateY(0); }
  40% { opacity: 1; transform: translateY(-3px); }
`;

const TypingDots = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 3px;
`;

const Dot = styled.span`
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--shy-green-dark);
  opacity: 0.4;
  animation: ${typingBounce} 1.4s infinite ease-in-out both;

  &:nth-child(2) {
    animation-delay: 0.2s;
  }
  &:nth-child(3) {
    animation-delay: 0.4s;
  }
`;

const ErrorMessage = styled(StatusMessage)`
  color: var(--status-red);
  border-color: #f6dcbe;
  background: #fdecec;
  flex-wrap: wrap;
`;

const RetryButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: none;
  background: none;
  color: inherit;
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
`;

const Composer = styled.div`
  padding: 12px 16px 16px;
  border-top: 1px solid var(--border-1);
  background: var(--shy-green-light);
  flex-shrink: 0;
`;

const ComposerBox = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 8px;
  border: 1px solid var(--border-2);
  border-radius: 12px;
  padding: 6px 6px 6px 12px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(31, 44, 61, 0.06);

  textarea {
    flex: 1;
    border: none;
    outline: none;
    resize: none;
    max-height: 120px;
    font-family: inherit;
    font-size: 13.5px;
    font-weight: 300;
    line-height: 1.5;
    color: var(--fg-1);
    padding: 6px 0;
    background: transparent;

    &::placeholder {
      color: var(--fg-3);
    }
  }
`;

const SendButton = styled.button`
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  flex-shrink: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  background: var(--shy-green-dark);
  color: #fff;
  transition: background 150ms ease, transform 100ms ease;

  &:hover:not(:disabled) {
    background: var(--shy-green-dark-hover, #008a44);
  }
  &:active:not(:disabled) {
    transform: scale(0.96);
  }
  &:disabled {
    background: var(--grey-100);
    color: var(--fg-3);
    cursor: default;
  }
`;

const TrustLine = styled.div`
  margin-top: 8px;
  font-size: 11px;
  font-weight: 300;
  color: var(--fg-3);
`;

const SidePanelBody = styled.div`
  flex: 1;
  padding: 16px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const NeutralCard = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px;
  border-radius: 8px;
  background: var(--grey-50);
  border: 1px solid var(--border-1);

  svg {
    margin-top: 2px;
    color: var(--shy-green-dark);
    font-size: 14px;
  }

  strong {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: var(--fg-1);
    margin-bottom: 3px;
  }

  p {
    margin: 0;
    font-size: 12.5px;
    font-weight: 300;
    color: var(--fg-2);
    line-height: 1.55;
  }
`;

const PrimaryButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 36px;
  padding: 0 16px;
  border: none;
  border-radius: 8px;
  background: var(--shy-green-dark);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  align-self: flex-start;
  transition: background 150ms ease;

  &:hover {
    background: var(--shy-green-dark-hover, #008a44);
  }
`;

/* ---- Onglet Nouveautés : liste d'articles puis lecture ---- */

const MutedNote = styled.div`
  font-size: 12.5px;
  font-weight: 300;
  color: var(--fg-2);
  padding: 4px 0;
`;

const ArticleCard = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  padding: 12px;
  border: 1px solid var(--border-1);
  border-radius: 8px;
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: border-color 150ms ease, background 150ms ease;

  &:hover {
    border-color: var(--border-2);
    background: var(--grey-50);
  }

  /* Le focus visible que le <button> natif offrait gratuitement. */
  &:focus-visible {
    outline: 2px solid var(--shy-green-dark);
    outline-offset: 2px;
  }

  /* Le chevron de fin de ligne */
  > svg:last-child {
    margin-top: 4px;
    margin-left: auto;
    flex-shrink: 0;
    color: var(--fg-3);
    font-size: 12px;
  }
`;

const ArticleCardIcon = styled.span`
  font-size: 16px;
  line-height: 1.3;
  flex-shrink: 0;
`;

const ArticleCardMain = styled.div`
  min-width: 0;
`;

const ArticleCardDate = styled.div`
  font-size: 11px;
  font-weight: 400;
  color: var(--fg-3);
  text-transform: capitalize;
  margin-bottom: 2px;
`;

const ArticleCardTitle = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: var(--fg-1);
  line-height: 1.35;
`;

const ArticleCardExcerpt = styled.p`
  margin: 4px 0 0;
  font-size: 12.5px;
  font-weight: 300;
  color: var(--fg-2);
  line-height: 1.5;

  /* Trois lignes suffisent en aperçu, le détail porte le texte complet. */
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

/* Les pouces de la carte, alignés à droite sous l'extrait. */
const ArticleCardActions = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-top: 6px;
`;

const BackButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  align-self: flex-start;
  padding: 0;
  border: none;
  background: none;
  color: var(--fg-2);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;

  &:hover {
    color: var(--fg-1);
  }
`;

const ArchiveLink = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  align-self: flex-start;
  margin-top: 4px;
  padding: 0;
  border: none;
  background: none;
  color: var(--shy-green-dark);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`;

/* Date à gauche, pouces à droite : la ligne où l'article ouvert se fait juger. */
const ArticleHeadRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const ArticleDate = styled.div`
  font-size: 11.5px;
  font-weight: 400;
  color: var(--fg-3);
  text-transform: capitalize;
`;

const ReactionButtons = styled.div`
  display: flex;
  gap: 2px;
  flex-shrink: 0;
`;

/* Même gabarit que FeedbackBtn (l'avis sur une réponse de Shyftie), en jaune : au repos les
   deux pouces sont déjà colorés, donc visibles, là où le gris de FeedbackBtn se fondait dans
   la carte. Les deux portent le même jaune, y compris le 👎 : c'est la direction du pouce qui
   dit l'avis, pas la couleur, et un rouge sur un désaccord se lit comme un reproche.
   L'état voté ne se distingue donc pas par la teinte mais par le pouce plein et la pastille. */
const ReactionBtn = styled.button<{ $active?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 7px;
  background: ${(p) => (p.$active ? 'var(--shy-yellow-light)' : 'transparent')};
  color: var(--shy-yellow);
  font-size: 13px;
  cursor: ${(p) => (p.disabled ? 'default' : 'pointer')};
  transition: background 150ms ease, color 150ms ease;

  /* Le survol ne repeint que le pouce NON voté : sur celui qui l'est, il annulerait la
     pastille qui porte justement l'information. */
  &:hover:not(:disabled) {
    background: ${(p) => (p.$active ? 'var(--shy-yellow-light)' : 'var(--shy-yellow-hover)')};
  }
`;

const ArticleTitle = styled.h3`
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--fg-1);
  line-height: 1.3;
`;

/* Une marge explicite : un espace en JSX ne survit pas au formatage. */
const ArticleTitleIcon = styled.span`
  margin-right: 6px;
`;

const TopicRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const TopicBadge = styled.span`
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--shy-green-light);
  color: var(--shy-green-dark);
  font-size: 11px;
  font-weight: 500;
`;

const ArticleProse = styled.div`
  /* App.scss pose "#root { white-space: pre-line }", hérité jusqu'ici. Les retours à la
     ligne que remark laisse entre deux blocs devenaient alors de vrais sauts de ligne :
     une ligne vide de 20.8px avant chaque titre, paragraphe et image, soit plus de 800px
     d'espace fantôme sur un article illustré. Le Markdown gère déjà ses sauts de ligne. */
  white-space: normal;

  font-size: 13px;
  font-weight: 300;
  color: var(--fg-2);
  line-height: 1.6;

  h1,
  h2,
  h3 {
    margin: 18px 0 6px;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--fg-1);
    line-height: 1.35;
  }

  p {
    margin: 0 0 10px;
  }

  ul,
  ol {
    margin: 0 0 10px;
    padding-left: 18px;
  }

  li {
    margin-bottom: 4px;
  }

  strong {
    font-weight: 600;
    color: var(--fg-1);
  }

  a {
    color: var(--shy-green-dark);
    text-decoration: underline;
  }

  /* Chaque image occupe son propre paragraphe : la marge du paragraphe suffit, en
     ajouter une ici doublerait l'espacement. */
  img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 0;
    border: 1px solid var(--border-1);
    border-radius: 8px;
  }

  /* Filet de sécurité contre un bloc Notion vide qui aurait échappé au convertisseur. */
  p:empty,
  blockquote:empty,
  li:empty {
    display: none;
  }

  hr {
    margin: 16px 0;
    border: none;
    border-top: 1px solid var(--border-1);
  }

  blockquote {
    margin: 0 0 10px;
    padding: 8px 12px;
    border-left: 3px solid var(--border-2);
    background: var(--grey-50);
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin: 0 0 10px;
    font-size: 12.5px;
  }

  th,
  td {
    padding: 6px 8px;
    border: 1px solid var(--border-1);
    text-align: left;
  }

  th {
    background: var(--grey-50);
    font-weight: 600;
    color: var(--fg-1);
  }
`;
