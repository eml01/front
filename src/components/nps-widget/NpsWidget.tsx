import { useAuthState } from '@/hooks/use-auth-state';
import { useLogNpsEvent, useNpsPending, useSubmitNpsResponse } from '@/hooks/use-nps';
import { NpsCategory } from '@/types/nps.model';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Actions,
  CloseButton,
  CommentArea,
  LaterButton,
  Question,
  SCALE_COLORS,
  ScaleLabels,
  ScaleRow,
  ScoreRecall,
  Sheet,
  SubmitButton,
  ThanksMessage,
  ThanksTitle,
  Tile,
  TopBar,
} from './styles';

type Step = 'score' | 'comment' | 'thanks';

const categoryForScore = (score: number): NpsCategory => {
  if (score <= 6) return 'detractor';
  if (score <= 8) return 'passive';
  return 'promoter';
};

// Slight delay so the sheet never appears in the middle of an action.
const SHOW_DELAY_MS = 1200;
const THANKS_AUTOCLOSE_MS = 2500;

const NpsWidget = () => {
  const { data } = useNpsPending();
  const { impersonate } = useAuthState();
  const logEvent = useLogNpsEvent();
  const submitResponse = useSubmitNpsResponse();

  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState(false);
  const [step, setStep] = useState<Step>('score');
  const [score, setScore] = useState<number | null>(null);
  const [comment, setComment] = useState('');

  const shownAt = useRef<number | null>(null);
  const shownLogged = useRef(false);

  const invitation = data?.invitation ?? null;
  const texts = data?.texts;

  // Reveal after a short delay once an invitation is available.
  useEffect(() => {
    if (!invitation) return;
    const timer = setTimeout(() => setReady(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [invitation]);

  // Never show the survey while impersonating a client account.
  const visible = Boolean(invitation && texts && ready && !closed && !impersonate);

  // Log the shown event exactly once when the widget becomes visible.
  useEffect(() => {
    if (visible && invitation && !shownLogged.current) {
      shownLogged.current = true;
      shownAt.current = Date.now();
      logEvent.mutate({ invitationId: invitation.id, eventType: 'shown' });
    }
  }, [visible, invitation, logEvent]);

  const handleSelectScore = useCallback(
    (value: number) => {
      if (!invitation) return;
      const isChange = score !== null && score !== value;
      setScore(value);
      logEvent.mutate({
        invitationId: invitation.id,
        eventType: isChange ? 'score_changed' : 'score_selected',
        payload: { score: value },
      });
    },
    [invitation, score, logEvent],
  );

  const handleDismiss = useCallback(() => {
    if (invitation) logEvent.mutate({ invitationId: invitation.id, eventType: 'dismissed' });
    setClosed(true);
  }, [invitation, logEvent]);

  const handleLater = useCallback(() => {
    if (invitation) logEvent.mutate({ invitationId: invitation.id, eventType: 'snoozed' });
    setClosed(true);
  }, [invitation, logEvent]);

  const handleSubmit = useCallback(() => {
    if (!invitation || score === null) return;
    const responseTimeMs = shownAt.current ? Date.now() - shownAt.current : undefined;

    submitResponse.mutate(
      {
        invitationId: invitation.id,
        payload: {
          score,
          comment: comment.trim() ? comment.trim() : null,
          response_time_ms: responseTimeMs,
          locale: data?.locale,
        },
      },
      {
        onSuccess: () => setStep('thanks'),
      },
    );
  }, [invitation, score, comment, data, submitResponse]);

  // Auto-close after the thank-you screen.
  useEffect(() => {
    if (step !== 'thanks') return;
    const timer = setTimeout(() => setClosed(true), THANKS_AUTOCLOSE_MS);
    return () => clearTimeout(timer);
  }, [step]);

  if (!visible || !invitation || !texts) return null;

  return (
    <Sheet role="dialog" aria-label="NPS">
      {step === 'thanks' ? (
        <>
          <ThanksTitle>{texts.thanks.title}</ThanksTitle>
          <ThanksMessage>{texts.thanks.message}</ThanksMessage>
        </>
      ) : (
        <>
          <TopBar>
            <Question>{step === 'score' ? texts.question : texts.open_question[categoryForScore(score ?? 0)]}</Question>
            {score === null && (
              <CloseButton type="button" aria-label="close" onClick={handleDismiss}>
                &times;
              </CloseButton>
            )}
          </TopBar>

          {step === 'score' && (
            <>
              <ScaleRow>
                {SCALE_COLORS.map((color, value) => (
                  <Tile
                    key={value}
                    type="button"
                    $color={color}
                    $selected={score === value}
                    $dimmed={score !== null}
                    onClick={() => handleSelectScore(value)}
                  >
                    {value}
                  </Tile>
                ))}
              </ScaleRow>
              <ScaleLabels>
                <span>{texts.scale.min}</span>
                <span>{texts.scale.max}</span>
              </ScaleLabels>
            </>
          )}

          {step === 'comment' && (
            <>
              <ScoreRecall>
                {texts.your_score.replace(':score', String(score))}
                <button type="button" onClick={() => setStep('score')}>
                  {texts.edit}
                </button>
              </ScoreRecall>
              <CommentArea
                placeholder={texts.comment_placeholder}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </>
          )}

          <Actions>
            {score === null ? (
              <LaterButton type="button" onClick={handleLater}>
                {texts.later}
              </LaterButton>
            ) : (
              <span />
            )}
            {step === 'score' ? (
              <SubmitButton type="button" disabled={score === null} onClick={() => setStep('comment')}>
                {texts.submit}
              </SubmitButton>
            ) : (
              <SubmitButton type="button" disabled={submitResponse.isLoading} onClick={handleSubmit}>
                {texts.submit}
              </SubmitButton>
            )}
          </Actions>
        </>
      )}
    </Sheet>
  );
};

export default NpsWidget;
