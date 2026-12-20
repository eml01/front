import { useAppState } from '@/hooks/use-app-state';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import { formatStampDay } from '../format';
import {
  faArrowRight,
  faArrowUpRightFromSquare,
  faCheck,
  faLock,
  faLockOpen,
  faPaperPlane,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import moment from 'moment';
import { payrollWorkingMonth, usePayrollMonth } from '../usePayrollMonth';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import {
  Bar,
  BarFill,
  Btn,
  Card,
  CardHead,
  Columns,
  CountBadge,
  Inline,
  LinkBtn,
  MonthStepper,
  Overline,
  PageHead,
  PageSubtitle,
  PageTitle,
  Pill,
  Spinner,
  Stack,
} from '../components/ui';
import {
  ClockingAnomalySummary,
  ClosingCheck,
  ClosingCheckCode,
  ClosingState,
  closePeriod,
  getClockingAnomalies,
  ClosingBatch,
  closeBatch,
  createBatch,
  deleteBatch,
  getClosingState,
  reopenBatch,
  reopenPeriod,
  revokeWaiver,
  waiveCheck,
} from '../api/closing';
import { GroupPayrollState, getGroupState } from '../api/group';
import ClosingBatches from '../components/ClosingBatches';
import { massValidateTimesheets } from '@/pages/app/reports/hr-sheets/api/timesheets';
import ClosingStateCard from '../components/ClosingStateCard';
import GroupClosingProgress from '../components/GroupClosingProgress';
import ClosingCheckModal from '../components/ClosingCheckModal';
import { anomalyLabel, checkDetail, checkTitleSentence } from '../components/closingChecks';

/* ------------------------------------------------------------------ pieces */

const BlockerRow = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 22px;
  border-bottom: 1px solid var(--shy-grey-150);

  &:last-child {
    border-bottom: none;
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex: 1;
    min-width: 0;
  }

  .title {
    font-size: 14px;
    font-weight: 600;
  }

  .detail {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }
`;

const TriggerList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-2);
  line-height: 1.5;

  > div {
    display: flex;
    gap: 10px;
  }

  svg {
    margin-top: 3px;
    color: var(--shy-green-dark);
    font-size: 11px;
  }
`;

/* ----------------------------------------------------------------- screens */

type Layout = 'verdict' | 'steps';
type PeriodState = 'blocked' | 'closed';

/**
 * Le suivi d'une revalidation : la validation de masse part en batch de jobs, on
 * relit l'etat jusqu'a 15 fois toutes les 2 s. Trente secondes couvrent largement
 * un mois d'un etablissement ; au-dela le message le dit plutot que d'attendre.
 */
const REVALIDATION_ATTEMPTS = 15;

const REVALIDATION_DELAY = 2000;

const ClosingScreen: React.FC = () => {
  const history = useHistory();
  const { t } = useTranslation();
  const { activeDepartment, features } = useAppState();
  /**
   * L'ecran de validation des pointages n'est pas monte partout : il demande la
   * fonctionnalite, l'acces aux pointages, et que le compte ne valide pas deja les
   * pointages libres. Sa route absente, /app/clockings/clocking-validation tombe sur
   * /app/clockings/:start, qui lit « clocking-validation » comme une date : la page
   * s'ouvre en « Invalid date » et l'API refuse un start qui n'est pas un entier.
   * Mieux vaut ne pas proposer le raccourci que d'y envoyer dans le mur.
   */
  const canHandleAnomalies =
    activeDepartment?.accountType !== 'RGPD' &&
    hasFeature(features, FeatureSlug.CLOCKING_VALIDATION) &&
    !!activeDepartment?.access?.clockings &&
    !activeDepartment?.clockinParams?.approveFreeclockin;

  const [month, setMonth] = usePayrollMonth(payrollWorkingMonth);
  const [state, setState] = useState<ClosingState | null>(null);
  const [anomalies, setAnomalies] = useState<ClockingAnomalySummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<ClosingCheckCode | null>(null);
  /** Le lot dont on lit les controles, null pour le mois entier. */
  const [batchId, setBatchId] = useState<number | null>(null);
  /** Les etablissements du fichier partage, quand le compte en configure plusieurs. */
  const [group, setGroup] = useState<GroupPayrollState | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    getClosingState(month, batchId)
      .then(setState)
      .catch(() => setError(t('payroll.closing.error-state')))
      .finally(() => setLoading(false));

    getGroupState(month)
      .then(setGroup)
      .catch(() => setGroup(null));

    const start = moment(month).startOf('month').format('YYYY-MM-DD');
    const end = moment(month).endOf('month').format('YYYY-MM-DD');
    getClockingAnomalies(start, end)
      .then(setAnomalies)
      .catch(() => setAnomalies(null));
  };

  useEffect(load, [month, batchId, activeDepartment?.id]);

  const batches = state?.batches ?? [];
  const batch = batchId === null ? null : batches.find((row) => row.id === batchId) ?? null;
  const closed = !!state?.closedAt;
  /**
   * Cette personne repond de la paie qui part, ou prepare seulement.
   *
   * Lu sur l'etat plutot que sur l'etablissement : c'est l'endpoint qui refusera
   * l'acte, et l'ecran ne doit pas proposer ce qu'il refusera. Absent le temps du
   * premier chargement, la valeur par defaut est celle du back.
   */
  const canApprove = (state?.level ?? 'approver') === 'approver';
  const blocking = (state?.checks ?? []).filter((check) => check.blocking && check.count > 0);
  const warnings = (state?.checks ?? []).filter((check) => !check.blocking && check.count > 0);
  const unwaived = blocking.filter((check) => !check.waived);

  /**
   * Les controles evalues, ceux qui echouent, et le total d'anomalies restantes :
   * l'anneau compte des controles, la phrase compte des corrections.
   */
  const evaluated = state?.checks ?? [];
  const failingChecks = evaluated.filter((check) => check.count > 0 && !check.waived);
  const corrections = failingChecks.reduce((total, check) => total + check.count, 0);

  const onWaive = async (check: ClosingCheckCode, reason: string, recordId?: number | null) => {
    if (reason.trim().length < 3) {
      setError(t('payroll.closing.waiver-reason-required'));

      return false;
    }

    setBusy(true);
    setError(null);
    try {
      setState(await waiveCheck({ month, check, reason: reason.trim(), recordId: recordId ?? null }));

      return true;
    } catch (exception) {
      setError(t('payroll.closing.error-waive'));

      return false;
    } finally {
      setBusy(false);
    }
  };

  const onRevoke = async (id: number) => {
    setBusy(true);
    try {
      setState(await revokeWaiver(id));
    } catch (exception) {
      setError(t('payroll.closing.error-revoke'));
    } finally {
      setBusy(false);
    }
  };

  const onClose = async () => {
    // La cloture n'envoie rien par elle-meme : elle enregistre que le mois est
    // controle, gele la periode quand le compte applique ses verrous, et ouvre
    // l'export. Promettre autre chose serait faux.
    const consequence = state?.lockEnforced
      ? t('payroll.closing.consequence-lock-on')
      : t('payroll.closing.consequence-lock-off');

    if (!window.confirm(t('payroll.closing.confirm-close', { month: moment(month).format('MMMM YYYY'), consequence }))) return;

    setBusy(true);
    setError(null);
    try {
      setState(await closePeriod(month));
    } catch (exception) {
      setError(t('payroll.closing.error-close'));
    } finally {
      setBusy(false);
    }
  };

  const onReopen = async () => {
    const why = window.prompt(t('payroll.closing.reopen-reason'));

    if (!why || why.trim().length < 3) return;

    setBusy(true);
    setError(null);
    try {
      setState(await reopenPeriod(month, why.trim()));
    } catch (exception) {
      setError(t('payroll.closing.error-reopen'));
    } finally {
      setBusy(false);
    }
  };

  const onCreateBatch = async (name: string, recordIds: number[]) => {
    setBusy(true);
    setError(null);
    try {
      setState(await createBatch(month, name, recordIds));

      return true;
    } catch (exception) {
      setError(
        (exception as { response?: { errors?: { recordIds?: string[] } } })?.response?.errors?.recordIds?.[0] ??
          t('payroll.closing.error-batch-create'),
      );

      return false;
    } finally {
      setBusy(false);
    }
  };

  const onCloseBatch = async (target: ClosingBatch) => {
    if (
      !window.confirm(
        t(
          target.recordIds.length > 1
            ? 'payroll.closing.confirm-batch-close-many'
            : 'payroll.closing.confirm-batch-close-one',
          { name: target.name, count: target.recordIds.length },
        ),
      )
    ) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      setState(await closeBatch(target.id, month));
      setBatchId(target.id);
    } catch (exception) {
      setError(t('payroll.closing.error-batch-close'));
    } finally {
      setBusy(false);
    }
  };

  const onReopenBatch = async (target: ClosingBatch) => {
    setBusy(true);
    setError(null);
    try {
      setState(await reopenBatch(target.id, month));
    } catch (exception) {
      setError(t('payroll.closing.error-batch-reopen'));
    } finally {
      setBusy(false);
    }
  };

  const onDeleteBatch = async (target: ClosingBatch) => {
    if (!window.confirm(t('payroll.closing.confirm-batch-delete', { name: target.name }))) return;

    setBusy(true);
    setError(null);
    try {
      setState(await deleteBatch(target.id, month));
      if (batchId === target.id) setBatchId(null);
    } catch (exception) {
      setError(t('payroll.closing.error-batch-delete'));
    } finally {
      setBusy(false);
    }
  };

  /**
   * Revalide des fiches, puis attend que le controle ait vraiment bouge.
   *
   * `mass-validate` part en batch de jobs et rend la main tout de suite : recharger
   * dans la seconde relisait l'etat d'avant, et l'alerte restait affichee jusqu'a
   * un rechargement manuel. On relit donc l'etat complet jusqu'a ce que le code ne
   * soit plus nomme, avec une borne : au-dela, le message le dit plutot que de
   * faire tourner l'ecran indefiniment.
   */
  const onRevalidate = async (recordIds: number[], code: string): Promise<boolean> => {
    if (!activeDepartment?.id) {
      return false;
    }

    await massValidateTimesheets({ departmentId: Number(activeDepartment.id), recordIds, month });

    const stillBlocking = (next: ClosingState): boolean =>
      (next.checks.find((entry) => entry.check === 'unmapped_code')?.subjects ?? []).some((subject) =>
        Object.keys(subject.codes ?? {}).includes(code),
      );

    for (let attempt = 0; attempt < REVALIDATION_ATTEMPTS; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, REVALIDATION_DELAY));

      try {
        const next = await getClosingState(month, batchId);
        setState(next);

        if (!stillBlocking(next)) {
          // Les autres cartes de l'ecran lisent la meme periode : elles suivent.
          load();

          return true;
        }
      } catch (exception) {
        return false;
      }
    }

    load();

    return false;
  };

  const step = (value: number) => setMonth(moment(month).add(value, 'month').format('YYYY-MM'));

  const detailCheck = (state?.checks ?? []).find((check) => check.check === detail) ?? null;

  return (
    <>
      <ClosingCheckModal
        check={detailCheck}
        month={month}
        partnerName={state?.partnerName ?? null}
        busy={busy}
        error={error}
        canApprove={canApprove}
        onClose={() => setDetail(null)}
        onWaive={onWaive}
        onRevoke={onRevoke}
        onLocked={load}
        onRevalidate={onRevalidate}
      />
      <PageHead>
        <Stack gap={4}>
          <Inline gap={12}>
            <PageTitle>{t('payroll.closing.title', { month: moment(month).format('MMMM YYYY') })}</PageTitle>
            {closed && <Pill tone="neutral">{t('payroll.closing.read-only')}</Pill>}
          </Inline>
          <PageSubtitle>
            {activeDepartment?.company ?? ''}
            {state?.lastClosedPeriod
              ? ` · ${t('payroll.closing.last-closing', { month: moment(state.lastClosedPeriod, 'YYYYMM').format('MMMM YYYY') })}`
              : ` · ${t('payroll.closing.no-closing')}`}
            {state?.partnerName ? ` · ${state.partnerName}${state.partnerRef ? ` ${state.partnerRef}` : ''}` : ''}
          </PageSubtitle>
        </Stack>
        <Inline gap={10}>
          <MonthStepper label={moment(month).format('MMMM YYYY')} onPrevious={() => step(-1)} onNext={() => step(1)} />
          {closed && canApprove && (
            <Btn type="button" onClick={onReopen} disabled={busy}>
              <FontAwesomeIcon icon={faLockOpen} style={{ fontSize: 11 }} />
              {t('payroll.closing.reopen-period')}
            </Btn>
          )}
        </Inline>
      </PageHead>

      {error && (
        <Card padded style={{ marginBottom: 16 }}>
          <span style={{ fontSize: 12, color: 'var(--status-red)' }}>{error}</span>
        </Card>
      )}

      {loading && !state && (
        <Card padded style={{ marginBottom: 16 }}>
          <Inline gap={12}>
            <Spinner />
            <span style={{ fontSize: 13 }}>{t('payroll.closing.loading')}</span>
          </Inline>
        </Card>
      )}

      {/*
        LOTS DE CLOTURE - deliberately hidden, not deleted.

        Splitting a month into batches answers a real need (transmitting students before
        the fixed staff, for instance) but it is a second way to think about a closing on
        top of the month itself, and no client has asked for it yet. Shown to everybody it
        mostly raises the question "what is a lot and do I need one".

        Kept behind `false` rather than commented out or removed: the JSX still
        type-checks, so a later change to ClosingBatches' props breaks the build here
        instead of leaving a component that quietly rotted. Everything behind it is
        untouched and working - the component, `api/closing.ts`, the V4 endpoints
        (`payroll/closing/batches`), the `payroll_closing_batches` table and the batch
        column on the checks - so bringing it back is this one word.

        Safe to hide today because nothing has used it: `payroll_closing_batches` is empty
        estate-wide. Check that again before re-enabling, and note that people in a batch
        leave the month's own count, so a batch created while this is hidden would be
        invisible yet still move the figures.
      */}
      {false && state && (
        <div style={{ marginBottom: 16 }}>
          <ClosingBatches
            batches={batches}
            unbatched={state.unbatched ?? []}
            selectedId={batchId}
            monthClosed={closed && batchId === null}
            busy={busy}
            timezone={activeDepartment?.timezone}
            onSelect={setBatchId}
            onCreate={onCreateBatch}
            onCloseBatch={onCloseBatch}
            onReopenBatch={onReopenBatch}
            onDeleteBatch={onDeleteBatch}
          />
        </div>
      )}

      {state && (
        <Columns>
          <Stack>
            <Card>
              <CardHead>
                <Overline>{t('payroll.closing.blocking-title')}</Overline>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: unwaived.length ? 'var(--status-red)' : 'var(--shy-green-dark)',
                  }}
                >
                  {unwaived.length
                    ? t(
                        unwaived.length > 1
                          ? 'payroll.closing.blocking-count-many'
                          : 'payroll.closing.blocking-count-one',
                        { count: unwaived.length },
                      )
                    : t('payroll.closing.nothing-blocking')}
                </span>
              </CardHead>

              {blocking.length === 0 && (
                <BlockerRow>
                  <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
                    {t('payroll.closing.no-blocking-check')}
                  </span>
                </BlockerRow>
              )}

              {blocking.map((check) => {
                // Les sujets sont par personne et par jour : sans dedoublonnage la meme
                // personne apparait trois fois dans l'apercu.
                const names = [...new Set(check.subjects.map((subject) => subject.name).filter(Boolean))];

                return (
                  <BlockerRow key={check.check} style={check.waived ? { opacity: 0.65 } : undefined}>
                    <CountBadge tone={check.waived ? 'neutral' : 'danger'}>{check.count}</CountBadge>
                    <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                      <span className="title">
                        {checkTitleSentence(t, check.check, check.count)}
                        {check.waived && <Pill tone="neutral">{t('payroll.closing.waived')}</Pill>}
                      </span>
                      <span className="detail">
                        {check.detail ?? checkDetail(t, check.check)}
                        {names.length > 0 && (
                          <>
                            {' '}
                            <strong style={{ fontWeight: 600 }}>
                              {names.slice(0, 3).join(', ')}
                              {names.length > 3 ? ` +${names.length - 3}` : ''}
                            </strong>
                          </>
                        )}
                      </span>
                    </Stack>
                    <Btn type="button" variant="primary" onClick={() => setDetail(check.check)}>
                      {t('payroll.closing.see-detail')}
                      <FontAwesomeIcon icon={faArrowRight} style={{ fontSize: 10 }} />
                    </Btn>
                  </BlockerRow>
                );
              })}
            </Card>

            <Card>
              <CardHead>
                <Overline>{t('payroll.closing.warnings-title')}</Overline>
                <span style={{ fontSize: 11, fontWeight: 300, color: 'var(--fg-2)' }}>
                  {t('payroll.closing.warnings-subtitle')}
                </span>
              </CardHead>

              {warnings.map((check) => (
                <BlockerRow key={check.check}>
                  <CountBadge tone="warning">{check.count}</CountBadge>
                  <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                    <span className="title">{checkTitleSentence(t, check.check, check.count)}</span>
                    <span className="detail">{check.detail ?? checkDetail(t, check.check)}</span>
                  </Stack>
                  <Btn type="button" onClick={() => setDetail(check.check)}>
                    {t('payroll.closing.see-detail')}
                    <FontAwesomeIcon icon={faArrowRight} style={{ fontSize: 10 }} />
                  </Btn>
                </BlockerRow>
              ))}

              {anomalies && anomalies.total > 0 && (
                <BlockerRow>
                  <CountBadge tone="warning">{anomalies.total}</CountBadge>
                  <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                    <span className="title">
                      {checkTitleSentence(t, 'clocking_anomaly', anomalies.total)}
                    </span>
                    <span className="detail">
                      {anomalies.byCode
                        .slice(0, 4)
                        .map((entry) => `${entry.count} ${anomalyLabel(t, entry.code)}`)
                        .join(' · ')}
                      {anomalies.byCode.length > 4 ? ' ...' : ''}
                    </span>
                  </Stack>
                  {canHandleAnomalies && (
                    <Btn type="button" onClick={() => history.push('/app/clockings/clocking-validation')}>
                      {t('payroll.closing.handle-anomalies')}
                      <FontAwesomeIcon icon={faArrowRight} style={{ fontSize: 10 }} />
                    </Btn>
                  )}
                </BlockerRow>
              )}

              {anomalies?.disabled && (
                <BlockerRow>
                  <CountBadge tone="neutral">?</CountBadge>
                  <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                    <span className="title">{t('payroll.closing.anomalies-unchecked')}</span>
                    <span className="detail">
                      {t('payroll.closing.anomalies-disabled')}
                    </span>
                  </Stack>
                </BlockerRow>
              )}

              {warnings.length === 0 && !anomalies?.disabled && (!anomalies || anomalies.total === 0) && (
                <BlockerRow>
                  <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
                    {t('payroll.closing.nothing-to-report')}
                  </span>
                </BlockerRow>
              )}
            </Card>
          </Stack>

          <Stack>
            {/* L'etat et l'avancement ouvrent la colonne de droite : le verdict se lit
                a cote de la liste de ce qui le retient, pas au-dessus d'elle. */}
            <ClosingStateCard
              passed={evaluated.length - failingChecks.length}
              total={evaluated.length}
              corrections={corrections}
              closed={closed}
              closedLabel={
                state.closedAt
                  ? t('payroll.closing.closed-at', { stamp: formatStampDay(state.closedAt, activeDepartment?.timezone) })
                  : undefined
              }
              blocking={unwaived.length}
              busy={busy}
              batchName={batch?.name ?? null}
              canClose={canApprove}
              onClose={() => (batch ? onCloseBatch(batch) : onClose())}
            />

            {group && group.departments.some((department) => department.exportedTogether) && (
              <GroupClosingProgress
                departments={group.departments.filter((department) => department.exportedTogether)}
                currentDepartmentId={group.currentDepartmentId}
              />
            )}

            <Card padded>
              <Stack gap={14}>
                <Overline>{t('payroll.closing.triggers-title')}</Overline>
                <TriggerList>
                  <div className="trigger">
                    <FontAwesomeIcon icon={faLock} />
                    <span>
                      {state.lockEnforced
                        ? t('payroll.closing.trigger-lock-on')
                        : t('payroll.closing.trigger-lock-off')}
                    </span>
                  </div>
                  <div className="trigger">
                    <FontAwesomeIcon icon={faPaperPlane} />
                    <span>
                      {/* Controle stricte : la cloture n'ouvre pas seulement l'export,
                          elle en est la condition. Le dire ici evite de chercher
                          pourquoi le bouton Generer refuse de partir. */}
                      {state.strictClosing
                        ? state.partnerName
                          ? t('payroll.closing.trigger-export-strict-partner', { partner: state.partnerName })
                          : t('payroll.closing.trigger-export-strict')
                        : state.partnerName
                        ? t('payroll.closing.trigger-export-partner', { partner: state.partnerName })
                        : t('payroll.closing.trigger-export-none')}
                    </span>
                  </div>
                  <div className="trigger">
                    <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                    <span>{t('payroll.closing.trigger-reopen')}</span>
                  </div>
                </TriggerList>
              </Stack>
            </Card>

            {/* Verrou non applique : ni compteur de semaines, ni lien vers un ecran qui
                n'empeche rien. */}
            {state.lockEnforced && canApprove && (
              <Card padded>
                <Stack gap={12}>
                  <Overline>{t('payroll.closing.lock-title')}</Overline>
                  <Inline style={{ justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 12, color: 'var(--fg-2)' }}>{t('payroll.closing.weeks-locked')}</span>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>
                      {state.weeksLocked} / {state.weeksTotal}
                    </span>
                  </Inline>
                  <Bar>
                    <BarFill
                      width={state.weeksTotal ? (state.weeksLocked / state.weeksTotal) * 100 : 0}
                      color={state.weeksLocked === state.weeksTotal ? 'var(--accent)' : 'var(--status-orange)'}
                    />
                  </Bar>
                  {state.lockedThrough && (
                    <span style={{ fontSize: 11, fontWeight: 300, color: 'var(--fg-2)' }}>
                      {t('payroll.closing.locked-through', { date: moment(state.lockedThrough).format('DD/MM/YYYY') })}
                    </span>
                  )}
                  <LinkBtn type="button" onClick={() => history.push('/app/payroll/locking')}>
                    {t('payroll.closing.open-locking')}
                  </LinkBtn>
                </Stack>
              </Card>
            )}

            {canApprove && (
              <Card padded>
                <Stack gap={10}>
                  <Overline>{t('payroll.closing.exports-title')}</Overline>
                  <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
                    {t('payroll.closing.exports-hint')}
                  </span>
                  <LinkBtn type="button" onClick={() => history.push('/app/payroll/export')}>
                    {t('payroll.closing.go-to-exports')}
                    <FontAwesomeIcon icon={faArrowRight} style={{ fontSize: 10, marginLeft: 5 }} />
                  </LinkBtn>
                </Stack>
              </Card>
            )}
          </Stack>
        </Columns>
      )}
    </>
  );
};

export default ClosingScreen;
