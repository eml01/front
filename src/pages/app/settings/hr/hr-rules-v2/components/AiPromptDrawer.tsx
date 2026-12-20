import { useAppState } from '@/hooks/use-app-state';
import { CloseOutlined, SendOutlined } from '@ant-design/icons';
import { Alert, Button, Drawer, Input, Space, Tag } from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styled from 'styled-components';
import {
  actionTagColor,
  conditionTagColor,
  conditionTypeLabel,
  scopeLabel,
  summarizeAction,
  summarizeCondition,
} from '../helpers';
import { ChatMessage, useRuleAi } from '../hooks/useRuleAi';
import { ConditionType, IHrRuleV2Payload } from '../types';

interface Props {
  visible: boolean;
  onClose: () => void;
  onUseRule: (draft: IHrRuleV2Payload) => void;
}

interface FinalRule {
  rule: IHrRuleV2Payload;
  explanation: string | null;
  warnings: string[];
  confidence: number;
}

const AiPromptDrawer: React.FC<Props> = ({ visible, onClose, onUseRule }) => {
  const { t } = useTranslation();
  const { chat, loading } = useRuleAi();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState<string>('');
  const [final, setFinal] = useState<FinalRule | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) {
      setMessages([]);
      setDraft('');
      setFinal(null);
      setErrorMsg(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, final]);

  const send = async () => {
    const trimmed = draft.trim();
    if (!trimmed) return;

    const next: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(next);
    setDraft('');
    setErrorMsg(null);

    const resp = await chat(next);
    if (resp.kind === 'error') {
      setErrorMsg(resp.message);
      return;
    }
    if (resp.kind === 'message') {
      setMessages([...next, { role: 'assistant', content: resp.content }]);
      return;
    }
    const intro = resp.explanation || t('HR.RULES_V2.AI.GENERATED', 'Règle générée');
    setMessages([...next, { role: 'assistant', content: intro }]);
    setFinal({
      rule: resp.rule,
      explanation: resp.explanation,
      warnings: resp.warnings,
      confidence: resp.confidence,
    });
  };

  const handleUse = () => {
    if (!final) return;
    onUseRule(final.rule);
    onClose();
  };

  const reset = () => {
    setMessages([]);
    setFinal(null);
    setErrorMsg(null);
    setDraft('');
  };

  const examplePrompt = t(
    'HR.RULES_V2.AI.EXAMPLE_PROMPT',
    'Mets le code SUR50 pour tous les étudiants qui dépassent 10h par jour. Pour les heures qui dépassent uniquement, ajoute le code en plus du code normal.',
  );

  const isEmpty = messages.length === 0 && !final;

  const composer = !final ? (
    <ComposerBox>
      <Input.TextArea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onPressEnter={(e) => {
          if (!e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
        placeholder={
          isEmpty
            ? examplePrompt
            : t('HR.RULES_V2.AI.REPLY_PLACEHOLDER', 'Répondez à la question…')
        }
        autoSize={isEmpty ? { minRows: 5, maxRows: 14 } : { minRows: 2, maxRows: 8 }}
        disabled={loading}
        bordered={false}
        className="composer-input"
      />
      <div className="actions-bar">
        <Button
          type="primary"
          loading={loading}
          disabled={draft.trim().length === 0}
          onClick={send}
          icon={<SendOutlined />}
        >
          {isEmpty
            ? t('HR.RULES_V2.AI.GENERATE', 'Générer')
            : t('HR.RULES_V2.AI.SEND', 'Envoyer')}
        </Button>
      </div>
    </ComposerBox>
  ) : null;

  return (
    <StyledDrawer
      title={
        <div className="ai-drawer-title">
          <Space>
            {t('HR.RULES_V2.AI.TITLE', "Générer une règle avec l'IA")}
            <Tag color="purple">Beta</Tag>
          </Space>
          <Button
            type="text"
            shape="circle"
            icon={<CloseOutlined />}
            onClick={onClose}
            aria-label={t('GLOBAL.CLOSE', 'Close')}
          />
        </div>
      }
      closable={false}
      width={680}
      placement="right"
      visible={visible}
      onClose={onClose}
    >
      <div className="chat-frame">
        {isEmpty ? (
          <>
            <div className="welcome">
              <p>
                {t(
                  'HR.RULES_V2.AI.HELP',
                  "Décrivez une règle en langage naturel ou posez-moi une question sur vos règles existantes. Je propose les conditions et actions, ou j'explique celles déjà en place.",
                )}
              </p>
              <p className="hint">
                <strong>{t('HR.RULES_V2.AI.EXAMPLE_LABEL', 'Exemple :')}</strong>{' '}
                <em>{examplePrompt}</em>
              </p>
              <p className="hint">
                <strong>{t('HR.RULES_V2.AI.EXAMPLE_LABEL_2', 'Ou demandez :')}</strong>{' '}
                <em>
                  {t(
                    'HR.RULES_V2.AI.EXAMPLE_PROMPT_2',
                    'Explique-moi la règle #1 / Récapitule toutes mes règles.',
                  )}
                </em>
              </p>
            </div>
            <div className="composer-pin">{composer}</div>
          </>
        ) : (
          <>
            <div className="messages" ref={scrollRef}>
              {messages.map((m, i) => (
                <Bubble key={i} $role={m.role}>
                  <span className="role">
                    {m.role === 'user' ? t('HR.RULES_V2.AI.YOU', 'Vous') : 'IA'}
                  </span>
                  <div className="content">
                    {m.role === 'assistant' ? (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                    ) : (
                      m.content
                    )}
                  </div>
                </Bubble>
              ))}

              {loading && (
                <Bubble $role="assistant">
                  <span className="role">IA</span>
                  <span className="content">
                    <ThinkingIndicator />
                  </span>
                </Bubble>
              )}

              {errorMsg && (
                <Alert
                  type="error"
                  showIcon
                  message={t('HR.RULES_V2.AI.ERROR', 'La génération IA a échoué.')}
                  description={errorMsg}
                  style={{ marginTop: 8 }}
                />
              )}

              {final && <FinalCardWithContext final={final} />}
            </div>

            {final ? (
              <div className="final-actions">
                <Button onClick={reset}>{t('HR.RULES_V2.AI.RETRY', 'Essayer un autre prompt')}</Button>
                <Button type="primary" onClick={handleUse}>
                  {t('HR.RULES_V2.AI.USE', 'Utiliser cette règle')}
                </Button>
              </div>
            ) : (
              composer
            )}
          </>
        )}
      </div>
    </StyledDrawer>
  );
};

const FinalCardWithContext: React.FC<{ final: FinalRule }> = ({ final }) => {
  const { t } = useTranslation();
  const { userCategories, hrPartners, sections } = useAppState();
  const codes = (hrPartners ?? []).reduce<{ id: string; code: string; name: string }[]>(
    (acc, p) => acc.concat(p.codes ?? []),
    [],
  );
  return (
    <div className="final">
      <h4>{t('HR.RULES_V2.AI.PROPOSED_RULE', 'Règle proposée')}</h4>
      <div className="block">
        <strong>{t('HR.RULES_V2.CONDITIONS', 'Conditions')}</strong>
        <Space size={[4, 6]} wrap style={{ marginTop: 6 }}>
          {final.rule.conditions.map((c, i) => (
            <Tag key={i} color={conditionTagColor(c.condition_type)}>
              {conditionTypeLabel(c.condition_type as ConditionType, t)}{' '}
              <span style={{ opacity: 0.8 }}>{summarizeCondition(c, t, userCategories ?? [], sections ?? [])}</span>
            </Tag>
          ))}
        </Space>
      </div>
      <div className="block">
        <strong>{t('HR.RULES_V2.ACTIONS', 'Actions')}</strong>
        <Space size={[4, 6]} wrap style={{ marginTop: 6 }}>
          {final.rule.actions.map((a, i) => (
            <Tag key={i} color={actionTagColor(a.action_type)}>
              {summarizeAction(a, t, codes)}
              {a.scope ? <span style={{ opacity: 0.7 }}> · {scopeLabel(a.scope, t)}</span> : null}
            </Tag>
          ))}
        </Space>
      </div>
      {final.warnings.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginTop: 12 }}
          message={t('HR.RULES_V2.AI.WARNINGS', 'Avertissements')}
          description={
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {final.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          }
        />
      )}
    </div>
  );
};

/**
 * Cycles through Shyfter-themed thinking phrases while the AI runs.
 * Rather than a generic "..." we tell the user what the assistant is
 * busy doing in HR-domain terms (reading rules, crunching hours,
 * decoding conditions, ...). Each phrase shows for ~1.8s and fades
 * into the next; an inline three-dot animation keeps the visual
 * texture even when the same phrase happens to repeat.
 */
const ThinkingIndicator: React.FC = () => {
  const { t } = useTranslation();
  const phrases = useMemo(
    () => [
      t('HR.RULES_V2.AI.THINKING_1', 'Je cherche…'),
      t('HR.RULES_V2.AI.THINKING_2', 'Hmm, laissez-moi réfléchir'),
      t('HR.RULES_V2.AI.THINKING_3', 'Je consulte vos règles'),
      t('HR.RULES_V2.AI.THINKING_4', 'Ça vient…'),
      t('HR.RULES_V2.AI.THINKING_5', 'Ah, intéressant'),
      t('HR.RULES_V2.AI.THINKING_6', 'Je vérifie deux fois'),
      t('HR.RULES_V2.AI.THINKING_7', 'Presque…'),
      t('HR.RULES_V2.AI.THINKING_8', 'Ah non, je continue'),
      t('HR.RULES_V2.AI.THINKING_9', 'On y est presque'),
      t('HR.RULES_V2.AI.THINKING_10', 'Ah, j’ai quelque chose'),
      t('HR.RULES_V2.AI.THINKING_11', 'Je relis encore une fois'),
      t('HR.RULES_V2.AI.THINKING_12', 'Encore un petit instant'),
      t('HR.RULES_V2.AI.THINKING_13', 'Trouvé !'),
      t('HR.RULES_V2.AI.THINKING_14', 'Je rédige la réponse'),
    ],
    [t],
  );

  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      setIdx((i) => (i + 1) % phrases.length);
    }, 1800);
    return () => clearInterval(id);
  }, [phrases.length]);

  return (
    <span className="thinking">
      <span key={idx} className="thinking-text">
        {phrases[idx]}
      </span>
      <span className="thinking-dots">
        <span />
        <span />
        <span />
      </span>
    </span>
  );
};

const ComposerBox = styled.div`
  background: #fff;
  border: 1px solid #d9e0e8;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);

  .composer-input {
    padding: 14px 16px !important;
    resize: none !important;
    box-shadow: none !important;
    background: #fff !important;
  }

  .composer-input:focus {
    box-shadow: none !important;
  }

  .actions-bar {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-top: 1px solid #f1f3f5;
    background: #fafbfc;
  }
`;

const StyledDrawer = styled(Drawer)`
  .ant-drawer-header {
    padding: 16px 20px;
  }

  .ant-drawer-header-title {
    width: 100%;
  }

  .ant-drawer-title {
    width: 100%;
  }

  .ai-drawer-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .ai-drawer-title .anticon-close {
    color: #888;
  }

  /* Force full-height flex chain so the chat-frame really fills the drawer */
  .ant-drawer-content-wrapper {
    height: 100% !important;
  }

  .ant-drawer-content {
    height: 100% !important;
    display: flex !important;
    flex-direction: column !important;
    background: #efefef !important;
  }

  .ant-drawer-wrapper-body {
    flex: 1 !important;
    min-height: 0 !important;
    display: flex !important;
    flex-direction: column !important;
    background: #efefef !important;
  }

  .ant-drawer-body {
    flex: 1 1 auto !important;
    min-height: 0 !important;
    background: #efefef !important;
    padding: 0 !important;
    display: flex !important;
    flex-direction: column !important;
  }

  /* Footer prop is never set; defense-in-depth */
  .ant-drawer-footer {
    display: none !important;
  }

  .chat-frame {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    padding: 20px;
    gap: 12px;
  }

  /* Pin the composer / final-actions to the bottom edge regardless of
     whether the spacer worked. */
  .chat-frame > .composer-pin,
  .chat-frame > .final-actions {
    margin-top: auto;
  }

  .welcome {
    background: #fff;
    border: 1px solid #eef0f3;
    border-radius: 12px;
    padding: 16px;
    color: #555;
    font-size: 13px;
    flex-shrink: 0;
  }

  .welcome p {
    margin: 0 0 6px 0;
  }

  .welcome .hint {
    color: #888;
    margin-top: 8px;
  }

  .spacer {
    flex: 1;
  }

  .messages {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 4px;
  }

  .final-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding-top: 8px;
  }

  .final {
    background: #fff;
    border: 1px solid #eef0f3;
    border-radius: 12px;
    padding: 16px;
    margin-top: 8px;
  }

  .final h4 {
    margin: 0 0 12px 0;
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #666;
  }

  .final .block {
    margin-bottom: 12px;
  }

  .final .block:last-child {
    margin-bottom: 0;
  }
`;

const Bubble = styled.div<{ $role: 'user' | 'assistant' }>`
  display: flex;
  flex-direction: column;
  align-self: ${(p) => (p.$role === 'user' ? 'flex-end' : 'flex-start')};
  max-width: 90%;
  padding: 10px 14px;
  border-radius: 14px;
  background: ${(p) => (p.$role === 'user' ? '#0f8e3a' : '#fff')};
  color: ${(p) => (p.$role === 'user' ? '#fff' : '#222')};
  border: 1px solid ${(p) => (p.$role === 'user' ? '#0f8e3a' : '#eef0f3')};
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  font-size: 14px;
  line-height: 1.55;

  .role {
    font-size: 11px;
    font-weight: 600;
    opacity: 0.7;
    margin-bottom: 4px;
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }

  .content > *:first-child {
    margin-top: 0;
  }

  .content > *:last-child {
    margin-bottom: 0;
  }

  .content p {
    margin: 0 0 6px 0;
  }

  .content p + p {
    margin-top: 0;
  }

  .content h1,
  .content h2,
  .content h3,
  .content h4 {
    margin: 8px 0 2px 0;
    font-size: 14px;
    font-weight: 600;
  }

  .content ul,
  .content ol {
    margin: 2px 0 6px 0;
    padding-left: 20px;
  }

  .content li {
    margin: 0;
    line-height: 1.45;
  }

  .content li > p {
    margin: 0;
  }

  .content li + li {
    margin-top: 1px;
  }

  .content strong {
    font-weight: 600;
  }

  .content code {
    background: rgba(0, 0, 0, 0.06);
    padding: 1px 5px;
    border-radius: 3px;
    font-size: 12.5px;
  }

  .content hr {
    border: 0;
    border-top: 1px solid #eef0f3;
    margin: 8px 0;
  }

  .typing {
    color: #888;
    font-size: 18px;
    letter-spacing: 4px;
  }

  /* Rotating thinking phrase + dot cluster shown while the AI runs. */
  .thinking {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #5a6477;
    font-size: 13px;
    line-height: 1.4;
    font-style: italic;
  }

  /* The phrase fades + slides in each time the index changes (the
     parent re-keys the span on idx, so the animation re-fires
     naturally every ~1.8s). */
  .thinking-text {
    animation: thinking-fade 1.8s ease-in-out;
  }

  @keyframes thinking-fade {
    0%   { opacity: 0; transform: translateY(2px); }
    15%  { opacity: 1; transform: translateY(0);   }
    85%  { opacity: 1; transform: translateY(0);   }
    100% { opacity: 0.6; transform: translateY(-1px); }
  }

  .thinking-dots {
    display: inline-flex;
    gap: 3px;
  }

  .thinking-dots span {
    width: 5px;
    height: 5px;
    background: #5a6477;
    border-radius: 50%;
    animation: thinking-dot 1.2s infinite ease-in-out;
  }

  .thinking-dots span:nth-child(1) { animation-delay: 0s; }
  .thinking-dots span:nth-child(2) { animation-delay: 0.2s; }
  .thinking-dots span:nth-child(3) { animation-delay: 0.4s; }

  @keyframes thinking-dot {
    0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
    40%           { transform: scale(1);   opacity: 1;   }
  }
`;

export default AiPromptDrawer;
