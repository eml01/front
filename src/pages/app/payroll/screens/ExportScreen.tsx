import { faFileLines } from '@fortawesome/free-regular-svg-icons';
import { faChevronDown, faPaperPlane, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import AppContext from '@/pages/app/context';
import { openReportDownload } from '@/lib/reportDownload';
import { Modal, Tooltip, message } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import {
  Btn,
  Card,
  CardHead,
  GridRow,
  Inline,
  MonthStepper,
  Overline,
  PageHead,
  PageSubtitle,
  PageTitle,
  Pill,
  Spinner,
  Stack,
} from '../components/ui';
import ExportLaunchModal from '../components/ExportLaunchModal';
import { EMPTY, formatStamp, inZone } from '../format';
import { usePayrollMonth } from '../usePayrollMonth';
import {
  ExportContent,
  ExportHistory,
  ExportRun,
  getExportContent,
  getExportHistory,
  partnerRefusals,
  sendExportToPartner,
} from '../api/export';

/**
 * Exporter la paie.
 *
 * La page ne montre que deux choses : ce qui tourne maintenant, et ce qui est
 * deja parti. Toute la configuration d'un export (perimetre, periode, lot) vit
 * dans la popup : c'est un geste, pas un ecran.
 */

/** Combien de mois d'historique s'affichent avant de demander les precedents. */
const MONTHS_PER_PAGE = 6;

const HISTORY_TEMPLATE = '250px 1fr 1fr 150px 190px';

const Notice = styled.div<{ tone: 'warn' | 'danger' | 'ok' }>`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 300;
  line-height: 1.5;
  color: var(--fg-1);
  background: ${({ tone }) => (tone === 'danger' ? '#fef5f5' : tone === 'ok' ? 'var(--shy-green-light)' : '#fffcf5')};
  border: 1px solid
    ${({ tone }) => (tone === 'danger' ? '#f3d3d3' : tone === 'ok' ? 'var(--shy-green-light-2)' : '#f5e3be')};

  > svg {
    margin-top: 2px;
    color: ${({ tone }) => (tone === 'danger' ? 'var(--status-red)' : 'var(--status-orange)')};
  }
`;

/** Le bandeau de generation : un export tourne, ses fichiers arrivent. */
const Running = styled.div`
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 16px 22px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid var(--shy-green-light-2);
  box-shadow: var(--shadow-1);

  .texts {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
    min-width: 0;
  }

  .line {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }

  .title {
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
  }

  .detail {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
  }

  /*
   * Une barre qui va-et-vient, pas un pourcentage : les jobs d'export ne
   * remontent pas leur avancement, un chiffre serait invente.
   */
  .track {
    height: 6px;
    border-radius: 999px;
    background: var(--shy-grey-150);
    overflow: hidden;
  }

  .track span {
    display: block;
    width: 34%;
    height: 100%;
    border-radius: 999px;
    background: var(--accent);
    animation: payroll-export-slide 1.6s ease-in-out infinite;
  }

  .note {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
    flex: none;
    max-width: 220px;
    line-height: 1.5;
  }

  @keyframes payroll-export-slide {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(340%);
    }
  }
`;

/** Le contenu d'un export : qui est parti, avec quoi, et qui va manquer. */
const ContentPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 22px 18px 56px;
  background: var(--shy-grey-50);
  border-bottom: 1px solid var(--shy-grey-150);
  font-size: 12px;

  .stat {
    color: var(--fg-2);
  }

  .stat strong {
    color: var(--fg-1);
    font-weight: 600;
  }

  .stat.danger,
  .stat.danger strong {
    color: var(--status-red);
  }

  .people {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .person {
    display: grid;
    grid-template-columns: minmax(220px, 1.2fr) 1fr 80px;
    align-items: center;
    gap: 12px;
    padding: 5px 8px;
    border-radius: 8px;
    background: #fff;
  }

  .person.dropped {
    background: var(--bg-danger-soft);
  }

  .who {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
  }

  .niss,
  .contract {
    font-weight: 300;
    color: var(--fg-2);
    font-size: 11px;
  }

  .codes {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .code {
    padding: 0 6px;
    border-radius: 5px;
    background: var(--shy-grey-100);
    color: var(--fg-2);
    font-size: 10px;
    font-weight: 600;
  }

  .hours {
    text-align: right;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .empty {
    color: var(--fg-2);
    font-weight: 300;
  }
`;

/**
 * Un bouton, pas un lien : ce que la ligne porte est une adresse d'API, et
 * l'ouvrir est une navigation du navigateur, qui n'emporte pas le jeton. Le
 * fichier ne s'atteint qu'en demandant d'abord son URL signee.
 */
const FileLink = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0;
  border: none;
  background: none;
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--shy-green-dark);
  white-space: nowrap;
  cursor: pointer;

  &:hover {
    color: var(--shy-green-dark);
    text-decoration: underline;
  }
`;

const MoreMonths = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 13px;
  border: none;
  background: none;
  font-size: 12px;
  font-weight: 600;
  color: var(--shy-green-dark);
  cursor: pointer;
  font-family: inherit;

  &:hover {
    background: var(--shy-grey-50);
  }
`;

const Chevron = styled(FontAwesomeIcon)<{ $open?: boolean }>`
  font-size: 10px;
  color: var(--shy-grey-300);
  transition: transform 0.15s ease;
  transform: rotate(${({ $open }) => ($open ? '0deg' : '-90deg')});
`;

/**
 * Destination de l'export : le secretariat social vise.
 *
 * On ne dit que ce que la donnee porte. `export.partner` n'existe qu'apres une
 * transmission, et rien dans l'historique ne distingue un export jamais envoye
 * d'un export envoye avant que Shyfter ne l'enregistre : afficher "non transmis"
 * sur tout le passe serait une affirmation inventee. Le nom du fichier
 * partenaire nomme donc la destination, et la transmission ne s'affiche que
 * lorsqu'elle est datee.
 */
const destinationOf = (run: ExportRun): string | null => {
  if (run.export?.partner) {
    return run.export.partner;
  }

  const partnerFile = run.files.find((file) => !/excel|xlsx|\.xls/i.test(file.name));

  return partnerFile ? partnerFile.name.replace(/\.[a-z0-9]+$/i, '') : null;
};

/** Etat d'un export vis-a-vis du secretariat social. */
const runState = (
  t: TFunction,
  run: ExportRun,
): { label: string; tone: 'success' | 'danger' | 'warning' | 'neutral' } => {
  if (run.latestExport?.successful === false) return { label: t('payroll.export.state-failed'), tone: 'danger' };
  if (run.latestExport?.successful === true || run.export?.exported)
    return { label: t('payroll.export.state-sent'), tone: 'success' };
  if (run.latestExport?.sentAt) return { label: t('payroll.export.state-sending'), tone: 'warning' };
  if (run.files.length > 0) return { label: t('payroll.export.state-generated'), tone: 'success' };
  // Sans fichier, un export n'est en preparation que pendant sa premiere heure, ou tant que le
  // batch ne l'a pas dit fini : apres, il n'en produira plus (lances avant les instantanes de
  // septembre 2026, ou morts en route) et ne doit pas rester « en preparation » pour toujours.
  if (run.finishedAt || moment().diff(moment(run.createdAt), 'minutes') > 60) {
    return { label: t('payroll.export.state-no-files'), tone: 'neutral' };
  }

  return { label: t('payroll.export.state-preparing'), tone: 'warning' };
};

/** Le libelle d'un lien de fichier : EXCEL, ou le nom du secretariat social. */
const fileLabel = (t: TFunction, file: { name: string }, run: ExportRun): string => {
  if (/excel|xlsx|\.xls/i.test(file.name)) {
    return 'Excel';
  }

  return destinationOf(run) ?? file.name.split('.').pop()?.toUpperCase() ?? t('payroll.export.file-fallback');
};

/** Qui a lance la course, et depuis quel etablissement quand ce n'est pas ici. */
const launchedBy = (t: TFunction, run: ExportRun, departmentId?: number | string | null): string => {
  const author = run.createdBy?.displayName ?? '';
  const elsewhere = run.launchedFrom && Number(run.launchedFrom.departmentId) !== Number(departmentId);

  if (!elsewhere) {
    return author;
  }

  const from = t('payroll.export.launched-from', { name: run.launchedFrom!.name });

  return author ? `${author} · ${from}` : from;
};

/** Les exports d'un mois, le plus recent d'abord, exports hebdomadaires compris. */
const runsOfMonth = (runs: ExportRun[]): ExportRun[] =>
  runs
    .flatMap((run) => [run, ...(run.children ?? [])])
    .sort((left, right) => (left.createdAt < right.createdAt ? 1 : -1));

const ExportScreen: React.FC = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId, activeDepartment },
  } = useContext(AppContext);

  const router = useHistory();
  const { pathname, search } = useLocation();

  const [history, setHistory] = useState<ExportHistory | null>(null);
  const [loading, setLoading] = useState(false);
  const [month, setMonth] = usePayrollMonth(() => moment().subtract(1, 'month').format('YYYY-MM'));
  /**
   * Arrivee depuis un autre ecran qui vient de lancer la generation (launched=1
   * dans l'URL) : l'ecran demarre en mode suivi, comme si le lancement etait parti
   * d'ici. Le marqueur est retire aussitot, un rechargement plus tard ne doit pas
   * rejouer un suivi qui n'a plus lieu d'etre.
   */
  const [running, setRunning] = useState(() => new URLSearchParams(search).get('launched') === '1');
  const [launchOpen, setLaunchOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [visibleMonths, setVisibleMonths] = useState(MONTHS_PER_PAGE);
  /** Un envoi au secretariat social vient de partir : son etat se relit un peu plus tard. */
  const [pushes, setPushes] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(search);

    if (params.get('launched') === '1') {
      params.delete('launched');
      router.replace(`${pathname}?${params.toString()}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = (silent = false) => {
    if (!silent) setLoading(true);
    getExportHistory()
      .then((next) => {
        setHistory(next);

        // Fini quand le batch l'a dit, pas au premier fichier : l'Acerta sort avant
        // l'Excel, s'arreter de regarder trop tot laissait le second invisible
        // jusqu'a un rechargement manuel.
        if (next.exports.some((run) => run.period === month.replace('-', '') && run.finishedAt)) {
          setRunning(false);
        }
      })
      .catch(() => setHistory(null))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => load(), [activeDepartmentId]);

  /**
   * Pendant qu'un export tourne, ses fichiers apparaissent au fil des jobs :
   * on relit l'historique jusqu'a ce que la periode lancee porte des fichiers.
   */
  useEffect(() => {
    if (!running) return undefined;

    const timer = setInterval(() => load(true), 5000);
    const stop = setTimeout(() => setRunning(false), 300000);

    return () => {
      clearInterval(timer);
      clearTimeout(stop);
    };
  }, [running, activeDepartmentId]);

  /** L'envoi tourne en file d'attente : relu tout de suite, il n'aurait pas encore bouge. */
  useEffect(() => {
    if (!pushes) return undefined;

    const timer = setTimeout(() => load(true), 5000);

    return () => clearTimeout(timer);
  }, [pushes]);

  /** L'historique, groupe par mois : une ligne par mois, le detail au depli. */
  const months = useMemo(() => {
    const byPeriod = new Map<string, ExportRun[]>();

    (history?.exports ?? []).forEach((run) => {
      byPeriod.set(run.period, [...(byPeriod.get(run.period) ?? []), run]);
    });

    return [...byPeriod.entries()]
      .sort((left, right) => (left[0] < right[0] ? 1 : -1))
      .map(([period, runs]) => ({ period, runs: runsOfMonth(runs) }));
  }, [history]);

  const shown = months.slice(0, visibleMonths);
  const total = history?.exports.length ?? 0;

  return (
    <>
      <ExportLaunchModal
        open={launchOpen}
        month={month}
        onClose={() => setLaunchOpen(false)}
        onMonthChange={setMonth}
        onLaunched={() => {
          setRunning(true);
          load(true);
        }}
      />

      <PageHead style={{ marginBottom: 20 }}>
        <Stack gap={6}>
          <PageTitle>{t('payroll.export.title')}</PageTitle>
          <PageSubtitle>{t('payroll.export.subtitle')}</PageSubtitle>
        </Stack>
        <Inline gap={12} style={{ flex: 'none' }}>
          <MonthStepper
            label={moment(month, 'YYYY-MM').format('MMMM YYYY')}
            onPrevious={() => setMonth(moment(month, 'YYYY-MM').subtract(1, 'month').format('YYYY-MM'))}
            onNext={() => setMonth(moment(month, 'YYYY-MM').add(1, 'month').format('YYYY-MM'))}
          />
          <Btn type="button" variant="primary" big onClick={() => setLaunchOpen(true)}>
            <FontAwesomeIcon icon={faPaperPlane} style={{ fontSize: 11 }} />
            {t('payroll.export.generate')}
          </Btn>
        </Inline>
      </PageHead>

      {history?.down && (
        <Notice tone="danger" style={{ marginBottom: 16 }}>
          <FontAwesomeIcon icon={faTriangleExclamation} style={{ fontSize: 12 }} />
          <span>{t('payroll.export.partner-down')}</span>
        </Notice>
      )}

      {running && (
        <Running style={{ marginBottom: 20 }}>
          <Spinner />
          <div className="texts">
            <div className="line">
              <span className="title">{t('payroll.export.running')}</span>
              <span className="detail">{moment(month, 'YYYY-MM').format('MMMM YYYY')}</span>
            </div>
            <div className="track">
              <span />
            </div>
          </div>
          <span className="note">{t('payroll.export.running-note')}</span>
        </Running>
      )}

      <Card>
        <CardHead>
          <Overline>{t('payroll.export.history')}</Overline>
          <Inline gap={12}>
            {loading && <Spinner size={16} />}
            <span style={{ fontSize: 11, fontWeight: 300, color: 'var(--fg-2)' }}>
              {t(total > 1 ? 'payroll.export.count-many' : 'payroll.export.count-one', { count: total })} ·{' '}
              {activeDepartment?.company ?? ''}
            </span>
          </Inline>
        </CardHead>

        <GridRow template={HISTORY_TEMPLATE} head>
          <div>{t('payroll.export.col-period')}</div>
          <div>{t('payroll.export.col-launched')}</div>
          <div>{t('payroll.export.col-destination')}</div>
          <div>{t('payroll.export.col-state')}</div>
          <div className="right">{t('payroll.export.col-files')}</div>
        </GridRow>

        {!loading && months.length === 0 && (
          <GridRow template="1fr">
            <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>{t('payroll.export.empty')}</span>
          </GridRow>
        )}

        {shown.map(({ period, runs }) => (
          <MonthRows
            key={period}
            period={period}
            runs={runs}
            open={Boolean(expanded[period])}
            onToggle={() => setExpanded((current) => ({ ...current, [period]: !current[period] }))}
            onPushed={() => setPushes((count) => count + 1)}
          />
        ))}

        {months.length > visibleMonths && (
          <MoreMonths type="button" onClick={() => setVisibleMonths((value) => value + MONTHS_PER_PAGE)}>
            {t('payroll.export.more-months')}
            <FontAwesomeIcon icon={faChevronDown} style={{ fontSize: 9 }} />
          </MoreMonths>
        )}
      </Card>
    </>
  );
};

/**
 * Transmettre le mois au secretariat social qui attend un envoi explicite
 * (Securex, Liantis) : pour eux, generer ne fait que preparer les fichiers.
 *
 * Une fois lance, le bouton cede la place a "Envoi lance" : le job tourne en file
 * d'attente, l'historique ne le montre qu'apres coup, et un second clic
 * enverrait deux fois.
 */
const SendToPartner: React.FC<{ target: NonNullable<ExportRun['export']>; onPushed: () => void }> = ({
  target,
  onPushed,
}) => {
  const { t } = useTranslation();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const partner = target.partner;

  const send = (force = false) => {
    setSending(true);
    sendExportToPartner(target.url, force)
      .then(() => {
        setSent(true);
        message.success(t('payroll.export.push-launched-toast', { partner }));
        onPushed();
      })
      .catch((error) => {
        const refusals = partnerRefusals(error);

        // Le mois est deja parti : le back laisse renvoyer, mais pas sans le dire.
        if (refusals.export) {
          Modal.confirm({
            title: refusals.export[0],
            okText: t('payroll.export.push-force'),
            cancelText: t('GLOBAL.CANCEL'),
            onOk: () => send(true),
          });

          return;
        }

        Modal.error({
          title: t('payroll.export.push-failed', { partner }),
          content: Object.values(refusals).flat().join(' ') || undefined,
        });
      })
      .finally(() => setSending(false));
  };

  if (sent) {
    return (
      <span style={{ fontSize: 11, fontWeight: 300, color: 'var(--fg-2)', whiteSpace: 'nowrap' }}>
        {t('payroll.export.push-launched')}
      </span>
    );
  }

  return (
    <Btn
      type="button"
      variant="primary"
      disabled={sending}
      style={{ height: 30, padding: '0 12px', fontSize: 11 }}
      onClick={(event) => {
        event.stopPropagation();
        send();
      }}
    >
      {sending ? <Spinner size={12} /> : <FontAwesomeIcon icon={faPaperPlane} style={{ fontSize: 10 }} />}
      {t('payroll.export.push', { partner })}
    </Btn>
  );
};

/** Un mois de l'historique : sa ligne, et ses exports au depli. */
const MonthRows: React.FC<{
  period: string;
  runs: ExportRun[];
  open: boolean;
  onToggle: () => void;
  onPushed: () => void;
}> = ({ period, runs, open, onToggle, onPushed }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment, activeDepartmentId },
  } = useContext(AppContext);
  const latest = runs[0];
  const state = runState(t, latest);
  const destination = destinationOf(latest);
  /**
   * L'export du mois qui reste a transmettre. Le back ne decrit l'envoi que sur la
   * course la plus recente de la periode ; il reste proposable tant qu'il n'est pas
   * arrive sans erreur, un echec doit pouvoir se relancer.
   */
  const pushable = runs.find((run) => run.export && run.latestExport?.successful !== true);

  return (
    <>
      <GridRow template={HISTORY_TEMPLATE} style={{ padding: '14px 22px', cursor: 'pointer' }} onClick={onToggle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <Chevron icon={faChevronDown} $open={open} />
          <span style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap' }}>
            {moment(period, 'YYYYMM').format('MMMM YYYY')}
          </span>
          {runs.length > 1 && (
            <Tooltip title={t('payroll.export.runs-this-month', { count: runs.length })}>
              <Pill tone="neutral" style={{ height: 20, padding: '0 8px', fontSize: 10 }}>
                +{runs.length - 1}
              </Pill>
            </Tooltip>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <span style={{ fontSize: 13, fontWeight: 300, whiteSpace: 'nowrap' }}>
            {formatStamp(latest.createdAt, activeDepartment?.timezone)}
          </span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 300,
              color: 'var(--fg-2)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {launchedBy(t, latest, activeDepartmentId)}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, fontWeight: 300, color: 'var(--fg-2)', whiteSpace: 'nowrap' }}>
            {destination ?? <span style={{ color: 'var(--fg-3)' }}>{EMPTY}</span>}
          </span>
          {pushable?.export && (
            <SendToPartner
              // Un envoi qui aboutit change la cle : apres un echec, le bouton revient.
              key={`${pushable.id}:${pushable.latestExport?.exportedAt ?? ''}`}
              target={pushable.export}
              onPushed={onPushed}
            />
          )}
        </div>
        <div>
          <Pill tone={state.tone}>{state.label}</Pill>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 18, flexWrap: 'wrap' }}>
          {latest.files.length === 0 ? (
            <span style={{ fontSize: 11, color: 'var(--fg-3)' }}>{EMPTY}</span>
          ) : (
            latest.files.map((file) => (
              <Tooltip key={file.url} title={file.name}>
                <FileLink
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    openReportDownload(file.url);
                  }}
                >
                  <FontAwesomeIcon icon={faFileLines} style={{ fontSize: 11 }} />
                  {fileLabel(t, file, latest)}
                </FileLink>
              </Tooltip>
            ))
          )}
        </div>
      </GridRow>

      {open && runs.map((run) => <RunRow key={run.id} run={run} />)}
    </>
  );
};

/** Un export du mois, et son contenu au depli. */
const RunRow: React.FC<{ run: ExportRun }> = ({ run }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment, activeDepartmentId },
  } = useContext(AppContext);
  const state = runState(t, run);
  const destination = destinationOf(run);
  const [content, setContent] = useState<ExportContent | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  /**
   * Le contenu se lit des l'affichage de la ligne : la portee de l'export ("8
   * etablissements, 266 fiches") en fait partie, et une ligne qui n'annonce sa
   * portee qu'une fois depliee oblige a deplier pour savoir s'il faut deplier.
   */
  useEffect(() => {
    let mounted = true;

    getExportContent(run.id)
      .then((next) => mounted && setContent(next))
      .catch(() => mounted && setContent({ timesheetId: run.id, people: null }))
      .finally(() => mounted && setLoading(false));

    return () => {
      mounted = false;
    };
  }, [run.id]);

  /** La portee de l'export : ce qu'il a couvert, sans rien deviner. */
  const sheets = run.sheets ?? content?.totals?.people ?? null;
  const scope = [
    run.departments && run.departments.length > 0
      ? t(
          run.departments.length > 1 ? 'payroll.export.scope-departments-many' : 'payroll.export.scope-departments-one',
          { count: run.departments.length },
        )
      : null,
    sheets !== null
      ? t(sheets > 1 ? 'payroll.export.scope-sheets-many' : 'payroll.export.scope-sheets-one', { count: sheets })
      : null,
    run.batch ? t('payroll.export.scope-batch', { name: run.batch.name }) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const weekly = Boolean(run.start && run.end) && moment(run.end).diff(moment(run.start), 'days') < 20;

  return (
    <>
      <GridRow
        template={HISTORY_TEMPLATE}
        tone="muted"
        style={{ padding: '11px 22px 11px 56px', cursor: 'pointer' }}
        onClick={() => setOpen((value) => !value)}
      >
        <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
          {formatStamp(run.createdAt, activeDepartment?.timezone)}
          <span style={{ display: 'block', fontSize: 11 }}>{launchedBy(t, run, activeDepartmentId)}</span>
          {weekly && (
            <span style={{ display: 'block', fontSize: 11 }}>
              semaine du {inZone(run.start, activeDepartment?.timezone).format('DD/MM')} au{' '}
              {inZone(run.end, activeDepartment?.timezone).format('DD/MM')}
            </span>
          )}
        </span>
        <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
          {destination ?? EMPTY}
          {run.latestExport?.sentAt && (
            <span style={{ display: 'block', fontSize: 11 }}>
              {t('payroll.export.sent-on', { stamp: moment(run.latestExport.sentAt).format('DD/MM/YYYY HH:mm') })}
            </span>
          )}
        </span>
        <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
          {scope || (loading ? '...' : EMPTY)}
        </span>
        <div>
          <Pill tone={state.tone}>{state.label}</Pill>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 18, flexWrap: 'wrap' }}>
          {run.files.length === 0 ? (
            <span style={{ fontSize: 11, color: 'var(--fg-3)' }}>{EMPTY}</span>
          ) : (
            run.files.map((file) => (
              <Tooltip key={file.url} title={file.name}>
                <FileLink
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    openReportDownload(file.url);
                  }}
                >
                  <FontAwesomeIcon icon={faFileLines} style={{ fontSize: 11 }} />
                  {fileLabel(t, file, run)}
                </FileLink>
              </Tooltip>
            ))
          )}
        </div>
      </GridRow>

      {open && (
        <ContentPanel>
          {loading && <Spinner />}
          {!loading && content?.people === null && <span className="empty">{t('payroll.export.legacy-content')}</span>}
          {!loading && content?.people && content.totals && (
            <>
              <Inline gap={18} style={{ flexWrap: 'wrap' }}>
                <span className="stat">
                  <strong>{content.totals.people}</strong>{' '}
                  {t(content.totals.people > 1 ? 'payroll.export.people-many' : 'payroll.export.people-one')}
                </span>
                <span className="stat">
                  <strong>{content.totals.hours.toFixed(2).replace('.', ',')}</strong> {t('payroll.export.hours')}
                </span>
                {content.totals.droppedByPartner > 0 && (
                  <span className="stat danger">
                    <FontAwesomeIcon icon={faTriangleExclamation} style={{ fontSize: 11, marginRight: 5 }} />
                    <strong>{content.totals.droppedByPartner}</strong> {t('payroll.export.dropped-by-partner')}
                  </span>
                )}
              </Inline>

              <div className="people">
                {content.people.map((person) => (
                  <div className={`person${person.droppedByPartner ? ' dropped' : ''}`} key={person.recordId}>
                    <span className="who">
                      {person.name}
                      {person.nationalNumber && <span className="niss">{person.nationalNumber}</span>}
                      {person.droppedByPartner ? (
                        <Pill tone="danger">{t('payroll.export.no-contract')}</Pill>
                      ) : (
                        <span className="contract">{person.contracts.join(', ')}</span>
                      )}
                    </span>
                    <span className="codes">
                      {person.codes.map((code) => (
                        <Tooltip key={code.code} title={code.label}>
                          <span className="code">
                            {code.code} · {code.hours.toFixed(2).replace('.', ',')}
                          </span>
                        </Tooltip>
                      ))}
                    </span>
                    <span className="hours">{person.hours.toFixed(2).replace('.', ',')}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </ContentPanel>
      )}
    </>
  );
};

export default ExportScreen;
