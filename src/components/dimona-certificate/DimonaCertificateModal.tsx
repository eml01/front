import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCirclePlay, faClock, faFileLines } from '@fortawesome/free-regular-svg-icons';
import {
  faCheck,
  faChevronLeft,
  faCircleCheck,
  faCircleExclamation,
  faFileShield,
  faTriangleExclamation,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import {
  DimonaCertificatePrompt,
  DimonaCertificateStep,
  DimonaCredentialResult,
  DimonaRegistration,
} from '@/types/dimona-certificate.model';
import React, { useMemo, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import {
  BackButton,
  Badge,
  BlockingNotice,
  Body,
  CloseButton,
  Duration,
  Field,
  Footer,
  Head,
  Label,
  MultiBar,
  MultiHeader,
  MultiList,
  MultiRow,
  Note,
  Player,
  Primary,
  Progress,
  ResourceButton,
  Resources,
  Secondary,
  StyledModal,
  Steps,
  SuccessMark,
  TextLink,
} from './styles';

type Screen = 'why' | 'how' | 'input' | 'success' | 'tech' | 'risk';

interface Props {
  prompt: DimonaCertificatePrompt;
  submitting: boolean;
  onStep: (step: DimonaCertificateStep) => void;
  /** "Plus tard": recorded, holds the modal back until tomorrow. */
  onLater: () => void;
  /** The cross, the mask, Escape: nothing is recorded, it is back on the next load. */
  onDismiss: () => void;
  onClose: () => void;
  onSubmit: (credentials: { onssId: number; clientId: string }[]) => Promise<DimonaCredentialResult[]>;
  /**
   * Past the deadline, the only way out without renewing: the typed word, sent
   * to the back end, which records who accepted the consequence and when.
   * Resolves to false when it was refused.
   */
  onAcknowledgeRisk: (confirmation: string) => Promise<boolean>;
}

const MIN_CLIENT_ID_LENGTH = 4;

const DimonaCertificateModal: React.FC<Props> = ({
  prompt,
  submitting,
  onStep,
  onLater,
  onDismiss,
  onClose,
  onSubmit,
  onAcknowledgeRisk,
}) => {
  const { t } = useTranslation();
  const blocking = prompt.mode === 'blocking';
  const registrations = prompt.registrations;
  const multi = registrations.length > 1;

  // Somebody who already walked through the explanation comes back straight to
  // the field: the ONSS detour takes ten minutes and often happens elsewhere.
  const [screen, setScreen] = useState<Screen>(prompt.resume ? 'input' : 'why');
  const [values, setValues] = useState<Record<number, string>>(() =>
    registrations.reduce((acc: Record<number, string>, registration) => {
      acc[registration.id] = registration.validated ? registration.clientId || '' : '';
      return acc;
    }, {}),
  );
  const [errors, setErrors] = useState<Record<number, boolean>>({});
  // The risk screen: where the reader came from (so "Renouveler maintenant" puts
  // them back exactly there), what they typed, and whether it went through.
  const [riskReturn, setRiskReturn] = useState<Screen>('why');
  const [confirmation, setConfirmation] = useState('');
  const [acknowledging, setAcknowledging] = useState(false);
  const [riskRefused, setRiskRefused] = useState(false);
  const [validated, setValidated] = useState<Record<number, boolean>>(() =>
    registrations.reduce((acc: Record<number, boolean>, registration) => {
      acc[registration.id] = registration.validated;
      return acc;
    }, {}),
  );

  const pending = registrations.filter((registration) => !validated[registration.id]);
  const doneCount = registrations.length - pending.length;
  const single = registrations[0];
  const deadline = useMemo(() => new Date(prompt.deadline).toLocaleDateString(prompt.locale || 'fr'), [
    prompt.deadline,
    prompt.locale,
  ]);

  // The risk screen is a detour, not a step: no progress bar there.
  const stepIndex = screen === 'why' ? 1 : screen === 'how' ? 2 : screen === 'input' || screen === 'tech' ? 3 : 0;
  const confirmationWord = t('DIMONA_CERTIFICATE.RISK.WORD');
  const confirmationTyped = confirmation.trim().toUpperCase() === confirmationWord.toUpperCase();
  const stepNames = [t('DIMONA_CERTIFICATE.STEPS.WHY'), t('DIMONA_CERTIFICATE.STEPS.HOW'), t('DIMONA_CERTIFICATE.STEPS.INPUT')];

  const hasError = Object.keys(errors).some((key) => errors[Number(key)]);
  const filled = (id: number) => (values[id] || '').trim().length >= MIN_CLIENT_ID_LENGTH;
  const submittable = multi
    ? pending.some((registration) => filled(registration.id))
    : single && filled(single.id);

  /**
   * Where the back control leads. Nothing to go back to from the first screen,
   * and success is the end of the road, not a step.
   */
  const previousScreen: Screen | null =
    screen === 'how'
      ? 'why'
      : screen === 'input'
      ? 'how'
      : screen === 'tech'
      ? 'input'
      : screen === 'risk'
      ? riskReturn
      : null;

  /**
   * The cross and "Plus tard". Before the deadline they close as they always
   * did. Past it, closing is still possible but never silent: it goes through
   * the screen that spells out what not renewing costs, and asks for the word.
   */
  const askToClose = (fallback: () => void) => {
    if (!blocking) {
      fallback();
      return;
    }

    setRiskReturn(screen);
    setConfirmation('');
    setRiskRefused(false);
    setScreen('risk');
  };

  const acknowledgeRisk = async () => {
    if (!confirmationTyped || acknowledging) {
      return;
    }

    setAcknowledging(true);
    setRiskRefused(false);
    const accepted = await onAcknowledgeRisk(confirmation.trim());
    setAcknowledging(false);

    if (!accepted) {
      setRiskRefused(true);
    }
  };

  const goBack = () => {
    if (previousScreen) {
      setScreen(previousScreen);
    }
  };

  const go = (next: Screen, step?: DimonaCertificateStep) => {
    setScreen(next);
    if (step) {
      onStep(step);
    }
  };

  const submit = async () => {
    const payload = (multi ? pending : [single])
      .filter((registration) => registration && filled(registration.id))
      .map((registration) => ({ onssId: registration.id, clientId: (values[registration.id] || '').trim() }));

    if (payload.length === 0) {
      return;
    }

    const results = await onSubmit(payload);

    // A service that did not answer says nothing about what was typed, so the
    // value stays and the screen says so instead of blaming the customer.
    if (results.some((result) => result.status === 'unavailable')) {
      setScreen('tech');
      return;
    }

    const nextValidated = { ...validated };
    const nextErrors: Record<number, boolean> = {};

    results.forEach((result) => {
      if (result.status === 'valid') {
        nextValidated[result.onssId] = true;
        return;
      }

      // The checklist v4 returns is kept server-side, on the credential row, for
      // support to read. It is not printed here: its unmapped lines come straight
      // from the ONSS ("Forbidden: DAC: User doesn't have access to this
      // operation"), which tells a customer nothing and reads like a bug.
      nextErrors[result.onssId] = true;
    });

    setValidated(nextValidated);
    setErrors(nextErrors);

    if (registrations.every((registration) => nextValidated[registration.id])) {
      setScreen('success');
    }
  };

  const primaryLabel = () => {
    if (submitting) return t('DIMONA_CERTIFICATE.ACTIONS.VALIDATING');
    if (screen === 'why') return t('DIMONA_CERTIFICATE.ACTIONS.SEE_HOW');
    if (screen === 'how') return t('DIMONA_CERTIFICATE.ACTIONS.HAVE_ID');
    if (screen === 'success') return t('DIMONA_CERTIFICATE.ACTIONS.CLOSE');
    if (screen === 'tech') return t('DIMONA_CERTIFICATE.ACTIONS.RETRY');
    if (hasError) return t('DIMONA_CERTIFICATE.ACTIONS.RETRY');
    return multi ? t('DIMONA_CERTIFICATE.ACTIONS.VALIDATE_ALL') : t('DIMONA_CERTIFICATE.ACTIONS.VALIDATE');
  };

  const onPrimary = () => {
    if (submitting) return;
    if (screen === 'why') return go('how', 'how');
    if (screen === 'how') return go('input', 'input');
    if (screen === 'success') return onClose();
    if (screen === 'tech') return go('input');
    submit();
  };

  const primaryDisabled = (screen === 'input' && !submittable) || submitting;

  return (
    <StyledModal
      visible
      centered
      footer={null}
      closable={false}
      maskClosable={false}
      keyboard={!blocking}
      width={screen === 'how' && prompt.video ? 720 : 560}
      bodyStyle={{ padding: 0 }}
      onCancel={blocking ? undefined : onDismiss}
    >
      {blocking && (
        <BlockingNotice>
          <FontAwesomeIcon icon={faCircleExclamation} />
          <div>{t('DIMONA_CERTIFICATE.BLOCKING_NOTICE', { date: deadline })}</div>
        </BlockingNotice>
      )}

      <Head>
        <Badge>
          <span className="dot" />
          <span>{t('DIMONA_CERTIFICATE.BADGE')}</span>
        </Badge>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {previousScreen && (
            <BackButton type="button" title={t('DIMONA_CERTIFICATE.ACTIONS.BACK')} onClick={goBack}>
              <FontAwesomeIcon icon={faChevronLeft} />
              <span>{t('DIMONA_CERTIFICATE.ACTIONS.BACK')}</span>
            </BackButton>
          )}
          <CloseButton
            type="button"
            $disabled={screen === 'risk'}
            disabled={screen === 'risk'}
            title={blocking ? t('DIMONA_CERTIFICATE.CLOSE_BLOCKING') : t('DIMONA_CERTIFICATE.CLOSE_NORMAL')}
            onClick={() => askToClose(onDismiss)}
          >
            <FontAwesomeIcon icon={faXmark} />
          </CloseButton>
        </div>
      </Head>

      {stepIndex > 0 && (
        <Progress>
          <div className="segments">
            {[1, 2, 3].map((segment) => (
              <div key={segment} className={`segment${stepIndex >= segment ? ' on' : ''}`} />
            ))}
          </div>
          <div className="labels">
            <div>
              {t('DIMONA_CERTIFICATE.STEP_LABEL', { current: stepIndex, name: stepNames[stepIndex - 1] })}
            </div>
            {prompt.resume && screen === 'input' && <div className="resume">{t('DIMONA_CERTIFICATE.RESUME')}</div>}
          </div>
        </Progress>
      )}

      <Body>
        <h2 className={screen === 'why' || screen === 'risk' ? 'alert' : undefined}>
          {screen === 'why' && t('DIMONA_CERTIFICATE.WHY.TITLE')}
          {screen === 'how' && t('DIMONA_CERTIFICATE.HOW.TITLE')}
          {screen === 'input' &&
            (multi ? t('DIMONA_CERTIFICATE.MULTI.TITLE') : t('DIMONA_CERTIFICATE.INPUT.TITLE'))}
          {screen === 'success' && t('DIMONA_CERTIFICATE.SUCCESS.TITLE')}
          {screen === 'tech' && t('DIMONA_CERTIFICATE.TECH.TITLE')}
          {screen === 'risk' && t('DIMONA_CERTIFICATE.RISK.TITLE')}
        </h2>

        {screen === 'why' && (
          <>
            <p>{t('DIMONA_CERTIFICATE.WHY.BODY', { date: deadline })}</p>
            <Note $tone="green" style={{ marginTop: 20 }}>
              <FontAwesomeIcon icon={faClock} />
              <div>{t('DIMONA_CERTIFICATE.WHY.TIME')}</div>
            </Note>
          </>
        )}

        {screen === 'how' && (
          <>
            {prompt.video && (
              <Player>
                {/* Reached by clicking "Voir comment faire", so the browser has the user
                    gesture it wants and the video starts with its sound. Where a browser
                    refuses anyway, the Cloudflare player falls back to its own play button
                    over the poster, which is where this screen used to start. */}
                <iframe
                  title={t('DIMONA_CERTIFICATE.HOW.VIDEO_TITLE')}
                  src={`${prompt.video.src}?autoplay=true&poster=${encodeURIComponent(prompt.video.poster)}`}
                  allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                  allowFullScreen
                />
              </Player>
            )}
            {prompt.video && prompt.video.duration && (
              <div style={{ marginTop: 8 }}>
                <Duration>{prompt.video.duration}</Duration>
              </div>
            )}
            {!prompt.video && (
              <Note $tone="grey">
                <FontAwesomeIcon icon={faCirclePlay} />
                <div>{t('DIMONA_CERTIFICATE.HOW.NO_VIDEO')}</div>
              </Note>
            )}

            <Steps>
              {[1, 2, 3, 4].map((step) => (
                <li key={step}>
                  <span className="num">{step}</span>
                  <span>
                    {/* The two places the customer has to go are links, so nobody has
                        to search the ONSS site for them. */}
                    {step === 1 && prompt.portalUrl ? (
                      <Trans i18nKey="DIMONA_CERTIFICATE.HOW.STEP_1">
                        Connectez-vous sur
                        <a href={prompt.portalUrl} target="_blank" rel="noreferrer">
                          socialsecurity.be
                        </a>
                        avec itsme
                      </Trans>
                    ) : step === 2 && prompt.chamanUrl ? (
                      <Trans i18nKey="DIMONA_CERTIFICATE.HOW.STEP_2">
                        Ouvrez l'outil
                        <a href={prompt.chamanUrl} target="_blank" rel="noreferrer">
                          Chaman
                        </a>
                        , puis Gérer vos canaux techniques
                      </Trans>
                    ) : (
                      t(`DIMONA_CERTIFICATE.HOW.STEP_${step}`)
                    )}
                  </span>
                </li>
              ))}
            </Steps>

            <Resources>
              <ResourceButton
                href={prompt.certificateUrl || undefined}
                $disabled={!prompt.certificateUrl}
                download
                target="_blank"
                rel="noreferrer"
              >
                <FontAwesomeIcon icon={faFileShield} />
                <span>
                  {prompt.certificateUrl
                    ? t('DIMONA_CERTIFICATE.HOW.CERTIFICATE')
                    : t('DIMONA_CERTIFICATE.HOW.CERTIFICATE_PENDING')}
                </span>
              </ResourceButton>
              {prompt.articleUrl && (
                <ResourceButton href={prompt.articleUrl} target="_blank" rel="noreferrer">
                  <FontAwesomeIcon icon={faFileLines} />
                  <span>{t('DIMONA_CERTIFICATE.HOW.ARTICLE')}</span>
                </ResourceButton>
              )}
            </Resources>

            {!prompt.certificateUrl && (
              <Note $tone="orange" style={{ marginTop: 10 }}>
                <FontAwesomeIcon icon={faClock} />
                <div>{t('DIMONA_CERTIFICATE.HOW.CERTIFICATE_PENDING_HELP')}</div>
              </Note>
            )}

            {prompt.guideUrl && (
              <div style={{ marginTop: 12 }}>
                <a href={prompt.guideUrl} target="_blank" rel="noreferrer">
                  <TextLink>{t('DIMONA_CERTIFICATE.HOW.GUIDE_PDF')}</TextLink>
                </a>
              </div>
            )}
          </>
        )}

        {screen === 'input' && !multi && single && (
          <>
            <p style={{ marginBottom: 20 }}>{t('DIMONA_CERTIFICATE.INPUT.HELP')}</p>
            <Label htmlFor="dimona-client-id">{t('DIMONA_CERTIFICATE.INPUT.LABEL')}</Label>
            <Field
              id="dimona-client-id"
              type="text"
              autoComplete="off"
              $invalid={!!errors[single.id]}
              value={values[single.id] || ''}
              placeholder={t('DIMONA_CERTIFICATE.INPUT.PLACEHOLDER')}
              onChange={(event) => setValues({ ...values, [single.id]: event.target.value })}
            />
            {errors[single.id] && (
              <Note $tone="red" style={{ marginTop: 10 }}>
                <FontAwesomeIcon icon={faCircleExclamation} color="#ED6E5D" />
                <div>{t('DIMONA_CERTIFICATE.ERROR.REFUSED')}</div>
              </Note>
            )}
            {prompt.articleUrl && (
              <div style={{ marginTop: 12 }}>
                <a href={prompt.articleUrl} target="_blank" rel="noreferrer">
                  <TextLink>{t('DIMONA_CERTIFICATE.INPUT.WHERE')}</TextLink>
                </a>
              </div>
            )}
          </>
        )}

        {screen === 'input' && multi && (
          <>
            <p style={{ marginBottom: 16 }}>{t('DIMONA_CERTIFICATE.MULTI.HELP')}</p>
            <MultiHeader>
              <div>{t('DIMONA_CERTIFICATE.MULTI.PROGRESS', { done: doneCount, total: registrations.length })}</div>
              <div className="remaining">
                {t('DIMONA_CERTIFICATE.MULTI.REMAINING', { count: registrations.length - doneCount })}
              </div>
            </MultiHeader>
            <MultiBar>
              <span style={{ width: `${Math.round((doneCount / registrations.length) * 100)}%` }} />
            </MultiBar>
            <MultiList>
              {registrations.map((registration: DimonaRegistration) => {
                const done = validated[registration.id];
                const failed = !!errors[registration.id];

                return (
                  <MultiRow key={registration.id} $state={failed ? 'error' : done ? 'done' : 'todo'}>
                    <div className="who">
                      <div className="name">
                        {done && <FontAwesomeIcon icon={faCircleCheck} />}
                        <span>{registration.name || t('DIMONA_CERTIFICATE.MULTI.REGISTRATION')}</span>
                      </div>
                      <div className="onss">ONSS {registration.onss}</div>
                    </div>
                    <div className="value">
                      {done ? (
                        <div className="stored">
                          <span>{values[registration.id]}</span>
                        </div>
                      ) : (
                        <input
                          type="text"
                          autoComplete="off"
                          value={values[registration.id] || ''}
                          placeholder={t('DIMONA_CERTIFICATE.MULTI.PLACEHOLDER')}
                          onChange={(event) => setValues({ ...values, [registration.id]: event.target.value })}
                        />
                      )}
                    </div>
                  </MultiRow>
                );
              })}
            </MultiList>
            {hasError && (
              <Note $tone="red" style={{ marginTop: 12 }}>
                <FontAwesomeIcon icon={faCircleExclamation} color="#ED6E5D" />
                <div>{t('DIMONA_CERTIFICATE.MULTI.ERROR')}</div>
              </Note>
            )}
          </>
        )}

        {screen === 'success' && (
          <div style={{ padding: '4px 0 8px' }}>
            <SuccessMark>
              <FontAwesomeIcon icon={faCheck} />
            </SuccessMark>
            <p style={{ marginBottom: 16 }}>{t('DIMONA_CERTIFICATE.SUCCESS.BODY')}</p>
            <Note $tone="grey">
              <FontAwesomeIcon icon={faCircleExclamation} />
              <div>{t('DIMONA_CERTIFICATE.SUCCESS.KEEP_OLD')}</div>
            </Note>
          </div>
        )}

        {screen === 'risk' && (
          <>
            <Note $tone="red">
              <FontAwesomeIcon icon={faTriangleExclamation} color="#ED6E5D" />
              <div>{t('DIMONA_CERTIFICATE.RISK.CONSEQUENCE')}</div>
            </Note>
            <p style={{ margin: '20px 0 12px' }}>
              <Trans
                i18nKey="DIMONA_CERTIFICATE.RISK.INSTRUCTION"
                values={{ word: confirmationWord }}
                components={{ bold: <strong /> }}
              />
            </p>
            <Label htmlFor="dimona-risk-confirmation">{t('DIMONA_CERTIFICATE.RISK.LABEL')}</Label>
            <Field
              id="dimona-risk-confirmation"
              type="text"
              autoComplete="off"
              autoFocus
              $invalid={riskRefused}
              value={confirmation}
              placeholder={confirmationWord}
              onChange={(event) => {
                setConfirmation(event.target.value);
                setRiskRefused(false);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  acknowledgeRisk();
                }
              }}
            />
            {riskRefused && (
              <Note $tone="red" style={{ marginTop: 10 }}>
                <FontAwesomeIcon icon={faCircleExclamation} color="#ED6E5D" />
                <div>{t('DIMONA_CERTIFICATE.RISK.REFUSED')}</div>
              </Note>
            )}
            <p style={{ marginTop: 12, fontSize: 13, opacity: 0.72 }}>{t('DIMONA_CERTIFICATE.RISK.RECORDED')}</p>
          </>
        )}

        {screen === 'tech' && (
          <Note $tone="orange">
            <FontAwesomeIcon icon={faTriangleExclamation} />
            <div>{t('DIMONA_CERTIFICATE.TECH.BODY')}</div>
          </Note>
        )}
      </Body>

      {screen === 'risk' ? (
        <Footer>
          <Secondary type="button" $disabled={false} onClick={goBack}>
            {t('DIMONA_CERTIFICATE.ACTIONS.RENEW_NOW')}
          </Secondary>
          <Primary
            type="button"
            className={`danger${acknowledging ? ' loading' : ''}`}
            disabled={!confirmationTyped || acknowledging}
            onClick={acknowledgeRisk}
          >
            {acknowledging && <span className="spinner" />}
            <span>{t('DIMONA_CERTIFICATE.ACTIONS.CLOSE_ANYWAY')}</span>
          </Primary>
        </Footer>
      ) : (
        <Footer>
          {screen !== 'success' && (
            <Secondary type="button" $disabled={false} onClick={() => askToClose(onLater)}>
              {multi && screen === 'input'
                ? t('DIMONA_CERTIFICATE.ACTIONS.SAVE_LATER')
                : t('DIMONA_CERTIFICATE.ACTIONS.LATER')}
            </Secondary>
          )}
          <Primary
            type="button"
            className={submitting ? 'loading' : ''}
            disabled={primaryDisabled}
            onClick={onPrimary}
          >
            {submitting && <span className="spinner" />}
            <span>{primaryLabel()}</span>
          </Primary>
        </Footer>
      )}
    </StyledModal>
  );
};

export default DimonaCertificateModal;
