import {
  Button,
  Card,
  Col,
  Dropdown,
  Input,
  Menu,
  message,
  Modal,
  Popover,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import { CloseOutlined, DownOutlined } from '@ant-design/icons';
import Axios from 'axios';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ACCOUNT_TYPES_OTHERS,
  ACCOUNT_TYPES_ONBOARDING,
  ACCOUNT_TYPES_FINANCES,
  ACCOUNT_TYPES,
} from '@/types/account.model';
import ImpersonateButton from '@/pages/app/components/ImpersonateButton';

/**
 * Pricing Batch: the control tower of the automatic switch to the new pricing.
 *
 * Reads pricing_switch_targets through v3/super-admin/accounting/pricing/switch-targets.
 * The batches themselves are built and announced by two artisan commands
 * (accounting:pricing-switch-build-targets then accounting:pricing-offer-announce): this page
 * is deliberately read-only, because a mis-click here would mail two hundred clients.
 */

const API = `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/pricing/switch-targets`;
const SEND_API = `${API}/send`;
const statusApi = (accountId: number): string => `${API}/${accountId}/status`;
const batchStatusApi = `${API}/status`;
const mailPreviewApi = (accountId: number): string => `${API}/${accountId}/mail-preview`;
const applyNowApi = (accountId: number): string => `${API}/${accountId}/apply-now`;

/** Server-side ceiling, mirrored here so the button can say no before the request. */
const MAX_PER_SEND = 200;

type PlanningMode = 'next_invoice' | 'after_15_days';
interface PlanningRow {
  accountId: number;
  company: string;
  previousDate: string | null;
  announcedDate: string | null;
  scheduledDate: string | null;
  reason: string | null;
}
interface PlanningPreview {
  rows: PlanningRow[];
  token: string;
}

interface Row {
  accountId: number;
  company: string | null;
  country: string | null;
  language: string | null;
  accountType: string | null;
  departmentId: number | null;
  cohort: string | null;
  era: number | null;
  status: string;
  targetPack: string;
  advisedPack: string | null;
  advisedReasons: string[];
  advisedDrivers: string[];
  decidedPack: string | null;
  effectivePack: string;
  includedUsers: number;
  extraUsersPacks: number;
  totalUsers: number;
  boosters: string[];
  billingPeriod?: 'monthly' | 'yearly';
  currentYearlyCentimes?: number | null;
  newYearlyCentimes?: number | null;
  currentCentimes: number | null;
  newCentimes: number;
  newBreakdown: { label: string; centimes: number }[];
  /** The pack the account actually carries, null while nothing has been written yet. */
  livePack: string | null;
  /** Live billing differs from the campaign plan: swapped pack, negotiated price, boosters. */
  manualOverride: boolean;
  /** Chosen on the page. */
  confirmed: boolean;
  /** Mailed and switched anyway, never answered. */
  unconfirmed: boolean;
  deltaCentimes: number | null;
  announcedDate: string | null;
  scheduledDate: string | null;
  emailTemplate: string | null;
  emailRecipients: string[];
  emailSentAt: string | null;
  mail: {
    delivered: number;
    opened: number;
    openedHuman: number;
    openedMachine: number;
    clicked: number;
    failed: number;
    firstOpenedAt: string | null;
    lastEventAt: string | null;
  };
  pageFirstViewedAt: string | null;
  pageLastViewedAt: string | null;
  pageViewCount: number;
  decidedAt: string | null;
  decisionCount: number;
  appliedAt: string | null;
  offerUrl: string | null;
  notes: string | null;
}

interface Summary {
  total: number;
  /** Set aside by hand, and absent from every other figure here. */
  skipped: number;
  announced: number;
  /** Not mailed yet and whose amount actually rises: what is left of the operation. */
  pendingGainCount: number;
  pendingGainMonthlyCentimes: number;
  /** Not mailed yet and going down. To pull out of the queue: negative amount. */
  pendingLossCount: number;
  pendingLossMonthlyCentimes: number;
  /** Not mailed yet and not moving. */
  pendingFlatCount: number;
  delivered: number;
  opened: number;
  openedHuman: number;
  failed: number;
  viewed: number;
  decided: number;
  keptTargetPack: number;
  downgraded: number;
  pending: number;
  openRate: number | null;
  humanOpenRate: number | null;
  viewRate: number | null;
  decisionRate: number | null;
  currentMonthlyCentimes: number;
  projectedMonthlyCentimes: number;
  deltaMonthlyCentimes: number;
  confirmedCurrentMonthlyCentimes: number;
  confirmedMonthlyCentimes: number;
  confirmedDeltaMonthlyCentimes: number;
  /** Mailed, switch written, never answered. */
  unconfirmedCurrentMonthlyCentimes: number;
  unconfirmedMonthlyCentimes: number;
  unconfirmedDeltaMonthlyCentimes: number;
  /** Confirmed plus unconfirmed: everything announced. */
  announcedCurrentMonthlyCentimes: number;
  announcedMonthlyCentimes: number;
  announcedDeltaMonthlyCentimes: number;
  /** Accounts whose live pack no longer matches what the campaign expects. */
  manuallyChanged: number;
  advisedMonthlyCentimes: number;
  advisedDeltaMonthlyCentimes: number;
  decidedPacks: Record<string, number>;
  byStatus: Record<string, number>;
  byCohort: Record<string, number>;
  unknownUserCount: number;
  advisedPacks: Record<string, number>;
}

const STATUS_COLOURS: Record<string, string> = {
  prepared: 'default',
  announced: 'blue',
  viewed: 'gold',
  decided: 'green',
  live: 'purple',
  skipped: 'red',
};

/** Statuses an operator can set by hand. The api enforces the same list. */
const SETTABLE_STATUSES = ['prepared', 'announced', 'viewed', 'skipped'];

const PACK_COLOURS: Record<string, string> = {
  clockings: 'default',
  basic: 'cyan',
  standard: 'blue',
  pro: 'green',
};

/** Per-row amounts, where the cents are real: an invoice at 78,50 EUR must not read 79. */
const eur = (centimes: number | null): string =>
  centimes === null ? '—' : `${(centimes / 100).toFixed(2).replace('.', ',')} €`;

/** Campaign totals, where cents are noise and the magnitude is what matters. */
const eurTotal = (centimes: number | null): string =>
  centimes === null
    ? '—'
    : `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(centimes / 100)} €`;

const shortDate = (iso: string | null): string => (iso ? iso.slice(0, 10) : '—');

/**
 * Sorting is the server's job here. The table only ever holds one page, so sorting in the browser
 * would reorder fifty rows and call it a ranking: asking for the largest gap has to look at the
 * whole campaign. Columns declare sorter: true and the key travels to the api.
 */
const sortParam = (order: string | null | undefined): 'asc' | 'desc' | undefined =>
  order === 'ascend' ? 'asc' : order === 'descend' ? 'desc' : undefined;

/**
 * Gap bands, resolved on the server against the same figure the Écart column shows.
 *
 * Same widths in both directions: a client losing 120 € is as much a case to look at as one
 * gaining it. Bands never overlap at their edge, so a client at exactly 50 € belongs to one band
 * and not two, or the counts stop adding up.
 */
const GAP_BANDS = [
  { value: 'flat', label: 'Inchangé' },
  { value: '0-50', label: 'Hausse 0 à 50 €' },
  { value: '50-100', label: 'Hausse 50 à 100 €' },
  { value: '100-200', label: 'Hausse 100 à 200 €' },
  { value: '200+', label: 'Hausse 200 € et plus' },
  { value: 'down-0-50', label: 'Baisse 0 à 50 €' },
  { value: 'down-50-100', label: 'Baisse 50 à 100 €' },
  { value: 'down-100-200', label: 'Baisse 100 à 200 €' },
  { value: 'down-200+', label: 'Baisse 200 € et plus' },
];

const accountTypeLabel = (value: string): string =>
  [...ACCOUNT_TYPES, ...ACCOUNT_TYPES_ONBOARDING, ...ACCOUNT_TYPES_OTHERS, ...ACCOUNT_TYPES_FINANCES].find(
    (type) => type.value === value,
  )?.text ?? value;

const PricingBatchPage: React.FC = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [cohorts, setCohorts] = useState<string[]>([]);
  const [packs, setPacks] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [accountTypes, setAccountTypes] = useState<string[]>([]);
  const [language, setLanguage] = useState<string | undefined>(undefined);
  const [accountType, setAccountType] = useState<string | undefined>(undefined);
  // Account whose popover is open, at most one. Controlled so any action inside can close it:
  // antd only closes on an outside click, and a link opening a new tab left it hanging.
  const [openRow, setOpenRow] = useState<number | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [sending, setSending] = useState(false);
  const [planningIds, setPlanningIds] = useState<number[]>([]);
  const [planningAll, setPlanningAll] = useState(false);
  const [planningMode, setPlanningMode] = useState<PlanningMode>('after_15_days');
  const [planningPreview, setPlanningPreview] = useState<PlanningPreview | null>(null);
  const [planningBusy, setPlanningBusy] = useState(false);
  const [savingStatus, setSavingStatus] = useState<number | null>(null);
  const [savingBatch, setSavingBatch] = useState(false);
  // Account whose status picker is open, at most one.
  const [statusRow, setStatusRow] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [cohort, setCohort] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [targetPack, setTargetPack] = useState<string | undefined>(undefined);
  const [advisedPack, setAdvisedPack] = useState<string | undefined>(undefined);
  const [decidedPack, setDecidedPack] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState('');
  const [gapBand, setGapBand] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDir, setSortDir] = useState<'asc' | 'desc' | undefined>(undefined);
  const perPage = 50;

  const load = useCallback(() => {
    setLoading(true);
    Axios.get(API, {
      params: {
        cohort,
        status,
        language,
        accountType,
        targetPack,
        advisedPack,
        decidedPack,
        search: search || undefined,
        gapBand,
        sortBy,
        sortDir,
        page,
        perPage,
      },
    })
      .then(({ data }) => {
        setRows(data.rows ?? []);
        setSummary(data.summary ?? null);
        setCohorts(data.cohorts ?? []);
        setPacks(data.packs ?? []);
        setLanguages(data.languages ?? []);
        setAccountTypes(data.accountTypes ?? []);
        setTotal(data.pagination?.total ?? 0);
      })
      .catch(() => message.error('Impossible de charger les batchs'))
      .finally(() => setLoading(false));
  }, [
    cohort,
    status,
    language,
    accountType,
    targetPack,
    advisedPack,
    decidedPack,
    search,
    gapBand,
    sortBy,
    sortDir,
    page,
  ]);

  useEffect(() => {
    load();
  }, [load]);

  /** Selects every row matching the current filters, not just the page on screen. */
  const selectAllMatching = useCallback(() => {
    Axios.get(API, {
      params: {
        cohort,
        status,
        language,
        accountType,
        targetPack,
        advisedPack,
        decidedPack,
        search: search || undefined,
        gapBand,
        idsOnly: 1,
      },
    })
      .then(({ data }) => {
        const ids: number[] = data.accountIds ?? [];
        setSelected(ids);
        message.success(`${ids.length} ligne(s) sélectionnée(s)`);
      })
      .catch(() => message.error('Impossible de récupérer la sélection complète'));
  }, [cohort, status, language, accountType, targetPack, advisedPack, decidedPack, search, gapBand]);

  const previewPlanning = async (all = planningAll) => {
    setPlanningBusy(true);
    setPlanningPreview(null);
    try {
      const { data } = await Axios.post(`${API}/plan`, {
        ...(all ? { all: true } : { accountIds: planningIds }),
        mode: all ? 'after_15_days' : planningMode,
      });
      setPlanningPreview(data);
    } catch (error) {
      message.error(error?.response?.data?.message ?? 'Impossible de calculer les dates');
    } finally {
      setPlanningBusy(false);
    }
  };

  const confirmPlanning = async () => {
    if (!planningPreview) return;
    setPlanningBusy(true);
    try {
      const { data } = await Axios.post(`${API}/plan`, {
        ...(planningAll ? { all: true } : { accountIds: planningIds }),
        mode: planningAll ? 'after_15_days' : planningMode,
        apply: true,
        token: planningPreview.token,
      });
      message.success(`${data.updated} bascule(s) planifiée(s), ${data.skipped} compte(s) ignoré(s). Aucun mail envoyé.`);
      setPlanningAll(false);
      setPlanningIds([]);
      setPlanningPreview(null);
      setSelected([]);
      load();
    } catch (error) {
      setPlanningPreview(null);
      message.error(error?.response?.data?.message ?? 'Planification non enregistrée. Rechargez l’aperçu.');
    } finally {
      setPlanningBusy(false);
    }
  };

  const sendSelected = useCallback(() => {
    const pending = rows.filter((row) => selected.includes(row.accountId) && !row.emailSentAt);
    const alreadySent = selected.length - pending.length;

    Modal.confirm({
      title: `Envoyer l’annonce à ${selected.length} compte(s) ?`,
      width: 560,
      content: (
        <div>
          <p>
            Le mail part immédiatement vers les clients, avec le lien vers leur page d’offre. Cette
            action est irréversible.
          </p>
          {alreadySent > 0 ? (
            <p>
              {alreadySent} compte(s) de la sélection ont déjà reçu l’annonce et seront ignorés,
              jamais relancés.
            </p>
          ) : null}
          {selected.length > MAX_PER_SEND ? (
            <p style={{ color: '#a8071a' }}>
              Maximum {MAX_PER_SEND} comptes par envoi. Réduisez la sélection.
            </p>
          ) : null}
        </div>
      ),
      okText: 'Envoyer',
      okButtonProps: { danger: true, disabled: selected.length > MAX_PER_SEND },
      cancelText: 'Annuler',
      onOk: () => {
        setSending(true);
        return Axios.post(SEND_API, { accountIds: selected })
          .then(({ data }) => {
            message.success(`${data.sent} annonce(s) envoyée(s)`);
            const skipped = Object.entries(data.counts ?? {}).filter(([key]) => key !== 'sent');
            if (skipped.length > 0) {
              message.warning(
                `Ignorés : ${skipped.map(([key, count]) => `${count} ${key === 'invalid_dates' ? 'dates à replanifier' : key}`).join(', ')}`,
                6
              );
            }
            setSelected([]);
            load();
          })
          .catch((error) => {
            message.error(error?.response?.data?.message ?? "L'envoi a échoué");
          })
          .finally(() => setSending(false));
      },
    });
  }, [selected, rows, load]);

  /**
   * Same status for the whole selection, in one call.
   *
   * Behind a confirm because it moves rows an operator cannot see: the selection survives paging
   * and filtering, so twenty checkboxes can span pages nobody has looked at since. The server
   * refuses the accounts that have already decided and says how many, which is reported back
   * rather than hidden: a batch that silently skips rows is worse than one that refuses.
   */
  const changeStatusBatch = useCallback(
    (next: string) => {
      const count = selected.length;
      Modal.confirm({
        title: `Passer ${count} compte(s) en « ${next} » ?`,
        content:
          next === 'skipped'
            ? "Ces comptes sortent de la campagne : ils ne comptent plus dans le MRR projeté ni dans les taux, et ne recevront pas l'annonce."
            : 'Le statut est purement indicatif ici. Aucun mail ne part et l’historique d’envoi n’est pas touché.',
        okText: 'Changer le statut',
        cancelText: 'Annuler',
        onOk: () => {
          setSavingBatch(true);

          return Axios.patch(batchStatusApi, { accountIds: selected, status: next })
            .then(({ data }) => {
              message.success(`${data.updated} compte(s) en ${next}`);
              const noted = [
                data.decided ? `${data.decided} déjà décidé(s), inchangé(s)` : '',
                data.unchanged ? `${data.unchanged} déjà en ${next}` : '',
                data.missing ? `${data.missing} hors campagne` : '',
              ].filter(Boolean);
              if (noted.length > 0) {
                message.warning(noted.join(', '), 6);
              }
              setSelected([]);
              load();
            })
            .catch((error) => {
              message.error(error?.response?.data?.message ?? 'Statut non modifié');
            })
            .finally(() => setSavingBatch(false));
        },
      });
    },
    [selected, load]
  );

  /**
   * Writes the status straight away and reloads, so the totals under the cards follow: marking an
   * account skipped takes it out of what the campaign is worth, which is the point of doing it.
   */
  const changeStatus = useCallback(
    (accountId: number, next: string) => {
      setSavingStatus(accountId);
      Axios.patch(statusApi(accountId), { status: next })
        .then(() => {
          message.success(`#${accountId} : ${next}`);
          load();
        })
        .catch((error) => {
          message.error(error?.response?.data?.message ?? 'Statut non modifié');
        })
        .finally(() => setSavingStatus(null));
    },
    [load]
  );

  /**
   * Opens the mail an account would receive, in a tab of its own.
   *
   * Fetched rather than linked to: the api is authenticated by a token this app holds in memory
   * and adds to its own calls, so a plain link would arrive with no credentials and be refused.
   * The window is opened first, while we are still inside the click, because a browser only
   * trusts a popup a user asked for and would block one opened after the response comes back.
   */
  const openMailPreview = useCallback((accountId: number) => {
    const tab = window.open('', '_blank');
    if (!tab) {
      message.error('Autorisez les fenêtres surgissantes pour voir le mail');

      return;
    }
    tab.document.write('Chargement du mail…');

    Axios.get(mailPreviewApi(accountId), { responseType: 'text' })
      .then(({ data }) => {
        // Written through a blob so the page keeps its own document, scripts included, instead of
        // being pasted into one already open.
        tab.location.replace(URL.createObjectURL(new Blob([data], { type: 'text/html' })));
      })
      .catch((error) => {
        tab.close();
        message.error(error?.response?.data?.message ?? 'Aperçu indisponible');
      });
  }, []);

  /**
   * Switches the account with no mail at all. Behind a confirm because it changes what a real
   * customer is billed and, unlike the announcement, the client is never told.
   */
  const applyNow = useCallback(
    (accountId: number, company: string | null) => {
      Modal.confirm({
        title: 'Passer sur le nouveau prix maintenant ?',
        content: `${company ?? `#${accountId}`} bascule immédiatement sur son nouveau pack. Aucun mail n'est envoyé, le client n'est prévenu de rien.`,
        okText: 'Basculer sans prévenir',
        cancelText: 'Annuler',
        okButtonProps: { danger: true },
        onOk: () =>
          Axios.post(applyNowApi(accountId))
            .then(({ data }) => {
              message.success(`#${accountId} basculé sur ${data.packName}`);
              load();
            })
            .catch((error) => {
              message.error(error?.response?.data?.message ?? 'Bascule impossible');
            }),
      });
    },
    [load]
  );

  /**
   * The arrow is drawn from our own state rather than antd's, so it keeps pointing the right way
   * after a reload: the rows come back already sorted and the table has no way to work that out.
   */
  const sortOrderFor = useCallback(
    (key: string): 'ascend' | 'descend' | null => (sortBy === key ? (sortDir === 'desc' ? 'descend' : 'ascend') : null),
    [sortBy, sortDir],
  );

  const columns = useMemo(
    () => [
      {
        title: 'Compte',
        key: 'account',
        fixed: 'left' as const,
        width: 260,
        sorter: true,
        sortOrder: sortOrderFor('account'),
        render: (row: Row) => (
          <Popover
            trigger="click"
            placement="rightTop"
            visible={openRow === row.accountId}
            onVisibleChange={(visible) => setOpenRow(visible ? row.accountId : null)}
            title={row.company ?? `#${row.accountId}`}
            content={
              <Space direction="vertical" size={8} style={{ minWidth: 200 }}>
                {row.departmentId !== null ? (
                  <Link
                    to={`/app/super-admin/accounts/${row.accountId}/${row.departmentId}`}
                    target="_blank"
                    onClick={() => setOpenRow(null)}
                  >
                    Ouvrir la fiche super-admin
                  </Link>
                ) : (
                  <Typography.Text type="secondary">Aucun département actif</Typography.Text>
                )}
                {row.departmentId !== null ? (
                  <span onClick={() => setOpenRow(null)}>
                    <ImpersonateButton
                      accountId={String(row.accountId)}
                      departmentId={String(row.departmentId)}
                      size="small"
                    >
                      Impersonate
                    </ImpersonateButton>
                  </span>
                ) : null}
                {row.offerUrl ? (
                  // preview=1 so opening the page from here does not land in the client's own
                  // view counter, which is a signal about the client and not about us.
                  <a
                    href={`${row.offerUrl}?preview=1`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setOpenRow(null)}
                  >
                    Ouvrir la page d’offre
                  </a>
                ) : null}
                {/* The real mail for this account, rendered through the send path. It writes
                    nothing: the pack it needs lives inside a rolled-back transaction. */}
                <Typography.Link
                  onClick={() => {
                    setOpenRow(null);
                    openMailPreview(row.accountId);
                  }}
                >
                  Voir le mail envoyé
                </Typography.Link>
                <Typography.Link
                  onClick={() => {
                    setOpenRow(null);
                    applyNow(row.accountId, row.company);
                  }}
                >
                  Passer sur le nouveau prix maintenant
                </Typography.Link>
              </Space>
            }
          >
            <div style={{ cursor: 'pointer' }}>
              <div style={{ fontWeight: 600 }}>{row.company ?? `#${row.accountId}`}</div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                #{row.accountId}
                {row.country ? ` · ${row.country}` : ''}
                {row.cohort ? ` · ${row.cohort}` : ''}
              </Typography.Text>
            </div>
          </Popover>
        ),
      },
      {
        title: 'Langue',
        key: 'language',
        dataIndex: 'language',
        width: 130,
        sorter: true,
        sortOrder: sortOrderFor('language'),
        render: (value: string | null) => value || '—',
      },
      {
        title: 'Type de compte',
        key: 'accountType',
        dataIndex: 'accountType',
        width: 170,
        sorter: true,
        sortOrder: sortOrderFor('accountType'),
        render: (value: string | null) => (value ? accountTypeLabel(value) : '—'),
      },
      {
        title: 'Statut',
        key: 'status',
        dataIndex: 'status',
        width: 110,
        sorter: true,
        sortOrder: sortOrderFor('status'),
        // The tag stays the tag, and clicking it opens the four choices. Controlled like the
        // company popover: antd only closes on an outside click, so picking a status has to be
        // able to close it itself. Once the client has decided there is nothing to open.
        render: (value: string, row: Row) =>
          value === 'decided' || value === 'live' ? (
            <Tooltip title="Le client a décidé, ce statut n'est pas modifiable">
              <Tag color={STATUS_COLOURS[value] ?? 'default'}>{value}</Tag>
            </Tooltip>
          ) : (
            <Popover
              trigger="click"
              placement="bottom"
              visible={statusRow === row.accountId}
              onVisibleChange={(visible) => setStatusRow(visible ? row.accountId : null)}
              content={
                <Space direction="vertical" size={6} style={{ minWidth: 120 }}>
                  {SETTABLE_STATUSES.map((option) => (
                    <Tag
                      key={option}
                      color={option === value ? STATUS_COLOURS[option] ?? 'default' : undefined}
                      style={{
                        cursor: option === value ? 'default' : 'pointer',
                        margin: 0,
                        width: '100%',
                        textAlign: 'center',
                        opacity: option === value ? 1 : 0.85,
                      }}
                      onClick={() => {
                        setStatusRow(null);
                        if (option !== value) {
                          changeStatus(row.accountId, option);
                        }
                      }}
                    >
                      {option}
                    </Tag>
                  ))}
                </Space>
              }
            >
              <Tag
                color={STATUS_COLOURS[value] ?? 'default'}
                style={{ cursor: savingStatus === null ? 'pointer' : 'wait' }}
              >
                {savingStatus === row.accountId ? '…' : value}
              </Tag>
            </Popover>
          ),
      },
      {
        title: 'Pack conseillé',
        key: 'advised',
        width: 120,
        sorter: true,
        sortOrder: sortOrderFor('advised'),
        render: (row: Row) =>
          row.advisedPack ? (
            <Tooltip
              title={
                row.advisedReasons.length > 0
                  ? `Usage mesuré : ${row.advisedReasons.join(', ')}${
                      row.advisedDrivers.length > 0
                        ? `. Impose ce palier : ${row.advisedDrivers.join(', ')}`
                        : ''
                    }`
                  : 'Aucun usage mesuré'
              }
            >
              <Tag color={row.advisedPack === row.effectivePack ? 'green' : 'orange'}>
                {row.advisedPack}
              </Tag>
            </Tooltip>
          ) : (
            <Typography.Text type="secondary">—</Typography.Text>
          ),
      },
      {
        // The client's own choice, which is the only thing that overrides the recommendation.
        title: 'Choisi',
        key: 'decided',
        width: 110,
        sorter: true,
        sortOrder: sortOrderFor('decided'),
        render: (row: Row) =>
          row.decidedPack ? (
            <Tooltip title={`Confirmé le ${shortDate(row.decidedAt)}`}>
              <Tag color={PACK_COLOURS[row.decidedPack] ?? 'default'}>{row.decidedPack}</Tag>
            </Tooltip>
          ) : (
            <Typography.Text type="secondary">—</Typography.Text>
          ),
      },
      {
        title: 'Users',
        key: 'users',
        width: 90,
        sorter: true,
        sortOrder: sortOrderFor('users'),
        render: (row: Row) => (
          <Tooltip title={row.notes ?? undefined}>
            <span>
              {row.totalUsers}
              {row.notes ? ' ?' : ''}
            </span>
          </Tooltip>
        ),
      },
      {
        title: 'Boosters',
        key: 'boosters',
        dataIndex: 'boosters',
        width: 150,
        sorter: true,
        sortOrder: sortOrderFor('boosters'),
        render: (boosters: string[]) =>
          boosters.length === 0 ? (
            <Typography.Text type="secondary">—</Typography.Text>
          ) : (
            <Space size={4} wrap>
              {boosters.map((booster) => (
                <Tag key={booster}>{booster}</Tag>
              ))}
            </Space>
          ),
      },
      {
        title: 'Actuel',
        key: 'currentCentimes',
        dataIndex: 'currentCentimes',
        width: 100,
        align: 'right' as const,
        sorter: true,
        sortOrder: sortOrderFor('currentCentimes'),
        render: (value: number | null, row: Row) => row.billingPeriod === 'yearly' ? (
          <div><strong>{eur(row.currentYearlyCentimes ?? null)} /an</strong><br /><small>({eur(value)} /mois)</small></div>
        ) : eur(value),
      },
      {
        title: 'Nouveau',
        key: 'newCentimes',
        dataIndex: 'newCentimes',
        width: 100,
        align: 'right' as const,
        sorter: true,
        sortOrder: sortOrderFor('newCentimes'),
        // The breakdown behind the figure, so a total nobody expected can be explained without
        // opening the account. Once a pack exists the amount is read from it, hand edits and
        // negotiated prices included, which is why the last line can be a correction.
        render: (value: number, row: Row) => (
          <Tooltip
            title={
              <div>
                {(row.newBreakdown ?? []).map((line) => (
                  <div key={line.label}>
                    {line.label} : {eur(line.centimes)} {row.billingPeriod === 'yearly' ? '/mois avant remise annuelle' : '/mois'}
                  </div>
                ))}
                {row.manualOverride ? (
                  <div style={{ marginTop: 6 }}>
                    Pack réellement en place : <strong>{row.livePack}</strong>. Montant lu sur le
                    compte, pas sur la campagne.
                  </div>
                ) : null}
              </div>
            }
          >
            <strong style={row.manualOverride ? { color: '#d46b08' } : undefined}>
              {row.billingPeriod === 'yearly' ? (
                <><span>{eur(row.newYearlyCentimes ?? null)} /an</span><br /><small>Remise de 15 % incluse</small><br /><small>({eur(value)} /mois)</small></>
              ) : eur(value)}
            </strong>
          </Tooltip>
        ),
      },
      {
        title: 'Écart',
        key: 'deltaCentimes',
        dataIndex: 'deltaCentimes',
        width: 110,
        align: 'right' as const,
        sorter: true,
        sortOrder: sortOrderFor('deltaCentimes'),
        render: (value: number | null, row: Row) =>
          value === null ? (
            '—'
          ) : (
            <span style={{ color: value > 0 ? '#237804' : '#a8071a' }}>
              {value > 0 ? '+' : ''}
              {row.billingPeriod === 'yearly' ? (
                <>{eur((row.newYearlyCentimes ?? 0) - (row.currentYearlyCentimes ?? 0))} /an<br /><small>({value > 0 ? '+' : ''}{eur(value)} /mois)</small></>
              ) : eur(value)}
            </span>
          ),
      },
      {
        title: 'Bascule',
        key: 'scheduled',
        width: 110,
        sorter: true,
        sortOrder: sortOrderFor('scheduled'),
        render: (row: Row) => (
          <Tooltip title={row.announcedDate ? `Annoncé : ${row.announcedDate}` : undefined}>
            {shortDate(row.scheduledDate)}
          </Tooltip>
        ),
      },
      {
        title: 'Mail',
        key: 'mail',
        width: 150,
        sorter: true,
        sortOrder: sortOrderFor('mail'),
        render: (row: Row) => (
          <div style={{ fontSize: 12 }}>
            <div>{row.emailSentAt ? `envoyé ${shortDate(row.emailSentAt)}` : 'pas envoyé'}</div>
            {row.mail.failed > 0 ? (
              <Typography.Text type="danger">échec de délivrance</Typography.Text>
            ) : row.mail.delivered > 0 ? (
              <Typography.Text type="secondary">délivré</Typography.Text>
            ) : row.emailSentAt ? (
              <Typography.Text type="secondary">délivrance inconnue</Typography.Text>
            ) : null}
            <Tooltip
              title={
                row.mail.opened > 0
                  ? `${row.mail.openedHuman} ouverture(s) humaine(s), ${row.mail.openedMachine} machine(s) selon Mailgun`
                  : undefined
              }
            >
              <Typography.Text
                type={row.mail.openedHuman > 0 ? undefined : 'secondary'}
                style={{ display: 'block' }}
              >
                {row.mail.openedHuman > 0
                  ? `ouvert ×${row.mail.openedHuman}`
                  : row.mail.opened > 0
                  ? 'ouvert (machine)'
                  : 'pas d’ouverture'}
              </Typography.Text>
            </Tooltip>
            {row.mail.clicked > 0 ? (
              <Typography.Text type="success" style={{ display: 'block' }}>
                lien cliqué ×{row.mail.clicked}
              </Typography.Text>
            ) : null}
            {row.emailRecipients.length > 0 ? (
              <Tooltip title={row.emailRecipients.join(', ')}>
                <Typography.Text type="secondary" style={{ display: 'block' }}>
                  {row.emailRecipients.length} destinataire{row.emailRecipients.length > 1 ? 's' : ''}
                </Typography.Text>
              </Tooltip>
            ) : null}
          </div>
        ),
      },
      {
        title: 'Page',
        key: 'page',
        width: 130,
        sorter: true,
        sortOrder: sortOrderFor('page'),
        render: (row: Row) => (
          <div style={{ fontSize: 12 }}>
            <div>{row.pageViewCount > 0 ? `${row.pageViewCount} visite(s)` : 'jamais vue'}</div>
            {row.pageLastViewedAt ? (
              <Typography.Text type="secondary">dernière {shortDate(row.pageLastViewedAt)}</Typography.Text>
            ) : null}
          </div>
        ),
      },
    ],
    // openRow is read by the company cell renderer: without it here the memo keeps the
    // first-render value and the popover can never open. Same reason for the status picker,
    // which reads savingStatus, statusRow and changeStatus.
    [openRow, savingStatus, statusRow, changeStatus, applyNow, openMailPreview, sortOrderFor]
  );

  return (
    <div style={{ padding: 24 }}>
      <Typography.Title level={3} style={{ marginBottom: 4 }}>
        Pricing Batch
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        Sélectionnez les comptes, planifiez leur bascule, puis vérifiez le mail avant d’envoyer l’annonce.
      </Typography.Paragraph>

      {summary ? (
        <>
          <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
            <Col xs={12} sm={8} md={4}>
              <Card size="small">
                <Statistic title="Comptes" value={summary.total} />
                {/* Said out loud rather than left to be noticed: the count dropping by twenty
                    after a skip is otherwise indistinguishable from a bug. */}
                {summary.skipped > 0 ? (
                  <Tooltip title="Écartés à la main. Ni dans les comptes, ni dans le MRR, ni dans les taux.">
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {summary.skipped} skipped, hors totaux
                    </Typography.Text>
                  </Tooltip>
                ) : null}
              </Card>
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Card size="small">
                <Statistic title="Annoncés" value={summary.announced} />
                {/* What is left to do, under the count of what is done. Only the accounts whose
                    amount rises: the flat and falling ones earn nothing by being sent, so
                    counting them here would overstate the work that is worth doing. */}
                <Tooltip
                  title={`${eurTotal(
                    summary.pendingGainMonthlyCentimes
                  )} par mois encore à annoncer, soit ${eurTotal(
                    summary.pendingGainMonthlyCentimes * 12
                  )} sur un an. ${summary.pendingLossCount} compte(s) en baisse, à sortir de la file plutôt qu'à envoyer, et ${
                    summary.pendingFlatCount
                  } dont le montant ne bouge pas.`}
                >
                  <div style={{ fontSize: 12, lineHeight: '18px' }}>
                    <Typography.Text type="secondary">{summary.skipped} skipped</Typography.Text>
                    <br />
                    <Typography.Text type="secondary">
                      {summary.pendingGainCount} à annoncer ({eurTotal(summary.pendingGainMonthlyCentimes)})
                    </Typography.Text>
                    {/* Named rather than merely excluded: these are the ones to take out of the
                        queue, and a number nobody can see is a number nobody acts on. */}
                    {summary.pendingLossCount > 0 ? (
                      <>
                        <br />
                        <Typography.Text type="warning">
                          {summary.pendingLossCount} en baisse ({eurTotal(summary.pendingLossMonthlyCentimes)})
                        </Typography.Text>
                      </>
                    ) : null}
                  </div>
                </Tooltip>
              </Card>
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Tooltip
                title={`${summary.opened} ouvertures toutes causes confondues (${summary.openRate ?? 0}%), dont ${summary.openedHuman} que Mailgun n'attribue pas à un robot, un proxy ou un préchargement. ${summary.failed} échec(s) de délivrance.`}
              >
                <Card size="small">
                  <Statistic
                    title="Ouvertures humaines"
                    value={summary.openedHuman}
                    suffix={summary.humanOpenRate !== null ? `· ${summary.humanOpenRate}%` : undefined}
                  />
                </Card>
              </Tooltip>
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Card size="small">
                <Statistic
                  title="Pages vues"
                  value={summary.viewed}
                  suffix={summary.viewRate !== null ? `· ${summary.viewRate}%` : undefined}
                />
              </Card>
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Card size="small">
                <Statistic
                  title="Décidés"
                  value={summary.decided}
                  suffix={summary.decisionRate !== null ? `· ${summary.decisionRate}%` : undefined}
                />
              </Card>
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Card size="small">
                <Statistic title="En attente" value={summary.pending} />
              </Card>
            </Col>
          </Row>

          <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
            <Col xs={12} md={4}>
              <Card size="small">
                <Statistic
                  title="Gain mensuel projeté"
                  value={eurTotal(summary.deltaMonthlyCentimes)}
                  valueStyle={{ color: '#8c8c8c' }}
                />
                <Tooltip
                  title={`Gain si chaque client suivait le conseil, soit ${eurTotal(
                    summary.advisedDeltaMonthlyCentimes * 12
                  )} sur un an`}
                >
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    conseillé : {eurTotal(summary.advisedDeltaMonthlyCentimes)}
                  </Typography.Text>
                </Tooltip>
              </Card>
            </Col>
            {/* Mailed, switch already written, never answered. Real money on the next invoice,
                but resting on the assumption that silence is acceptance, so it is kept apart
                from what clients actually agreed to. */}
            {/* All three cards are deltas, not totals, so the two on the left add up to the one
                on the right. A client who picked a cheaper pack subtracts from its card. */}
            <Col xs={12} md={4}>
              <Tooltip
                title={`Comptes à qui le mail est parti et qui n'ont rien confirmé : le passage est déjà enregistré. ${eurTotal(
                  summary.unconfirmedMonthlyCentimes
                )} contre ${eurTotal(summary.unconfirmedCurrentMonthlyCentimes)} avant.`}
              >
                <Card size="small">
                  <Statistic
                    title="New MRR non-confirmé"
                    value={eurTotal(summary.unconfirmedDeltaMonthlyCentimes)}
                    valueStyle={{ color: '#d46b08' }}
                  />
                </Card>
              </Tooltip>
            </Col>
            <Col xs={12} md={4}>
              <Tooltip
                title={`Comptes qui ont choisi leur pack sur la page. ${eurTotal(
                  summary.confirmedMonthlyCentimes
                )} contre ${eurTotal(summary.confirmedCurrentMonthlyCentimes)} avant.`}
              >
                <Card size="small">
                  <Statistic
                    title="New MRR confirmé"
                    value={eurTotal(summary.confirmedDeltaMonthlyCentimes)}
                    valueStyle={{ color: '#237804' }}
                  />
                </Card>
              </Tooltip>
            </Col>
            <Col xs={12} md={4}>
              <Tooltip
                title={`MRR net créé par la hausse sur tout ce qui est annoncé, confirmé et non confirmé : ${eurTotal(
                  summary.announcedMonthlyCentimes
                )} contre ${eurTotal(summary.announcedCurrentMonthlyCentimes)} avant. Soit ${eurTotal(
                  summary.announcedDeltaMonthlyCentimes * 12
                )} sur un an.`}
              >
                <Card size="small">
                  <Statistic
                    title="New MRR"
                    value={eurTotal(summary.announcedDeltaMonthlyCentimes)}
                    valueStyle={{ color: '#237804' }}
                    suffix={
                      summary.announcedCurrentMonthlyCentimes > 0
                        ? `· +${Math.round(
                            (summary.announcedDeltaMonthlyCentimes /
                              summary.announcedCurrentMonthlyCentimes) *
                              100
                          )}%`
                        : undefined
                    }
                  />
                </Card>
              </Tooltip>
            </Col>
            <Col xs={12} md={4}>
              <Card size="small">
                <Statistic
                  title="Gardent la cible / descendent"
                  value={`${summary.keptTargetPack} / ${summary.downgraded}`}
                />
              </Card>
            </Col>
          </Row>

          {Object.keys(summary.advisedPacks ?? {}).length > 0 ? (
            <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
              Usage mesuré sur trois mois :{' '}
              {Object.entries(summary.advisedPacks)
                .map(([pack, count]) => `${count} en ${pack}`)
                .join(', ')}
              . C’est un plancher : les vues jour, mois et opérationnelle ne laissent aucune trace en
              base, donc le conseil peut sous-estimer le besoin réel.
            </Typography.Paragraph>
          ) : null}

          {summary.unknownUserCount > 0 ? (
            <Typography.Paragraph type="warning" style={{ marginBottom: 16 }}>
              {summary.unknownUserCount} compte(s) sans compteur d’utilisateurs fiable, marqués d’un
              point d’interrogation dans la colonne Users. À vérifier dans l’app avant l’appel :
              chacun peut représenter 35 € de tranche non facturée.
            </Typography.Paragraph>
          ) : null}

          {summary.manuallyChanged > 0 ? (
            <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
              {summary.manuallyChanged} compte(s) portent un pack différent de celui prévu par la
              campagne, donc modifié à la main. Leur montant est lu sur le pack réel et non sur la
              campagne, prix négociés compris.
            </Typography.Paragraph>
          ) : null}
        </>
      ) : null}

      <Modal
        visible={planningAll || planningIds.length > 0}
        title={planningAll ? "Recalculer toutes les dates" : `Planifier la bascule de ${planningIds.length} compte(s)`}
        width={1000}
        onCancel={() => {
          if (!planningBusy) {
            setPlanningAll(false);
            setPlanningIds([]);
            setPlanningPreview(null);
          }
        }}
        closable={!planningBusy}
        maskClosable={!planningBusy}
        footer={[
          <Button key="preview" loading={planningBusy} onClick={() => previewPlanning()}>Afficher les dates</Button>,
          <Button
            key="confirm"
            type="primary"
            loading={planningBusy}
            disabled={!planningPreview?.rows.some((row) => !row.reason)}
            onClick={confirmPlanning}
          >
            Confirmer la planification
          </Button>,
        ]}
      >
        <Select<PlanningMode>
          value={planningMode}
          disabled={planningBusy || planningAll}
          style={{ width: '100%', marginBottom: 16 }}
          onChange={(value) => {
            setPlanningMode(value);
            setPlanningPreview(null);
          }}
          options={[
            { value: 'next_invoice', label: 'À la prochaine facture' },
            { value: 'after_15_days', label: 'Dans 15 jours : première facture à partir de J+15' },
          ]}
        />
        {planningAll ? (
          <Typography.Paragraph>
            Seuls les comptes dont la date peut être recalculée sont affichés, indépendamment des filtres et de la sélection.
            Les dates sont recalculées depuis aujourd’hui : première échéance à partir de J+15.
          </Typography.Paragraph>
        ) : null}
        <Typography.Paragraph>
          La date réelle suit l’échéance mensuelle ou annuelle de chaque compte. Les offres déjà
          annoncées ou consultées sont conservées. Les échéances du jour sont à vérifier séparément.
          Aucun mail n’est envoyé par cette action ; utilisez ensuite « Envoyer l’annonce ».
        </Typography.Paragraph>
        {planningAll && planningPreview ? (
          <Typography.Paragraph type="secondary">
            {planningPreview.rows.filter((row) => !row.reason).length} compte(s) à recalculer ·{' '}
            {planningPreview.rows.filter((row) => !!row.reason).length} compte(s) ignoré(s).
          </Typography.Paragraph>
        ) : null}
        {planningPreview ? (
          <Table<PlanningRow>
            size="small"
            rowKey="accountId"
            dataSource={planningAll ? planningPreview.rows.filter((row) => !row.reason) : planningPreview.rows}
            locale={{ emptyText: 'Aucun compte à replanifier' }}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 850 }}
            columns={[
              { title: 'Compte', dataIndex: 'company' },
              { title: 'Ancienne bascule', dataIndex: 'previousDate', render: shortDate },
              { title: 'Date minimale', dataIndex: 'announcedDate', render: shortDate },
              { title: 'Bascule réelle', dataIndex: 'scheduledDate', render: shortDate },
              { title: 'Résultat', dataIndex: 'reason', render: (value: string | null) => value || 'À planifier' },
            ]}
          />
        ) : null}
      </Modal>

      <Space style={{ marginBottom: 12 }} wrap>
        <Button
          disabled={sending || savingBatch || planningBusy}
          onClick={() => {
            setPlanningIds([]);
            setPlanningAll(true);
            setPlanningMode('after_15_days');
            previewPlanning(true);
          }}
        >
          Recalculer toutes les dates
        </Button>
        <Button
          disabled={selected.length === 0 || selected.length > MAX_PER_SEND || sending || savingBatch}
          onClick={() => {
            setPlanningAll(false);
            setPlanningIds([...selected]);
            setPlanningPreview(null);
          }}
        >
          Planifier la bascule ({selected.length})
        </Button>
        {selected.length > MAX_PER_SEND ? <Typography.Text type="secondary">200 comptes maximum par planification</Typography.Text> : null}
        <Button
          type="primary"
          danger
          disabled={selected.length === 0}
          loading={sending}
          onClick={sendSelected}
        >
          Envoyer l’annonce ({selected.length})
        </Button>
        <Button onClick={selectAllMatching}>Tout sélectionner ({total})</Button>
        {/* Statuses an operator owns, same four the api accepts. decided and live are absent
            here for the same reason they are absent from the row picker: they report facts. */}
        <Dropdown
          disabled={selected.length === 0 || savingBatch}
          overlay={
            <Menu onClick={({ key }) => changeStatusBatch(String(key))}>
              {SETTABLE_STATUSES.map((option) => (
                <Menu.Item key={option}>
                  <Tag color={STATUS_COLOURS[option] ?? 'default'} style={{ margin: 0 }}>
                    {option}
                  </Tag>
                </Menu.Item>
              ))}
            </Menu>
          }
        >
          <Button loading={savingBatch}>
            Changer le statut ({selected.length}) <DownOutlined />
          </Button>
        </Dropdown>
        <Tooltip title="Vider la sélection">
          <Button
            icon={<CloseOutlined />}
            aria-label="Vider la sélection"
            disabled={selected.length === 0}
            onClick={() => setSelected([])}
          />
        </Tooltip>
      </Space>

      <Space style={{ marginBottom: 16 }} wrap>
        <Select
          allowClear
          placeholder="Langue"
          style={{ minWidth: 150 }}
          value={language}
          onChange={(value) => {
            setLanguage(value);
            setPage(1);
            setSelected([]);
          }}
          options={languages.map((value) => ({ value, label: value }))}
        />
        <Select
          allowClear
          placeholder="Type de compte"
          style={{ minWidth: 180 }}
          value={accountType}
          onChange={(value) => {
            setAccountType(value);
            setPage(1);
            setSelected([]);
          }}
          options={accountTypes.map((value) => ({ value, label: accountTypeLabel(value) }))}
        />
        <Select
          allowClear
          placeholder="Cohorte"
          style={{ minWidth: 220 }}
          value={cohort}
          onChange={(value) => {
            setCohort(value);
            setPage(1);
          }}
          options={cohorts.map((value) => ({ value, label: value }))}
        />
        <Select
          allowClear
          placeholder="Statut"
          style={{ minWidth: 160 }}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          options={Object.keys(STATUS_COLOURS).map((value) => ({ value, label: value }))}
        />
        <Select
          allowClear
          placeholder="Pack proposé"
          style={{ minWidth: 150 }}
          value={targetPack}
          onChange={(value) => {
            setTargetPack(value);
            setPage(1);
          }}
          options={packs.map((value) => ({ value, label: value }))}
        />
        <Select
          allowClear
          placeholder="Pack conseillé"
          style={{ minWidth: 150 }}
          value={advisedPack}
          onChange={(value) => {
            setAdvisedPack(value);
            setPage(1);
          }}
          options={packs.map((value) => ({ value, label: value }))}
        />
        <Select
          allowClear
          placeholder="Pack choisi"
          style={{ minWidth: 150 }}
          value={decidedPack}
          onChange={(value) => {
            setDecidedPack(value);
            setPage(1);
          }}
          options={packs.map((value) => ({ value, label: value }))}
        />
        <Select
          allowClear
          placeholder="Palier d’écart"
          style={{ minWidth: 190 }}
          value={gapBand}
          onChange={(value) => {
            setGapBand(value);
            setPage(1);
          }}
          options={GAP_BANDS}
        />
        <Input.Search
          allowClear
          placeholder="Société, département, email ou id"
          style={{ minWidth: 260 }}
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </Space>

      <Table<Row>
        rowKey="accountId"
        rowSelection={{
          selectedRowKeys: selected,
          preserveSelectedRowKeys: true,
          onChange: (keys) => setSelected(keys.map(Number)),
          // Already announced rows cannot be re-sent, so they cannot be selected either.
          getCheckboxProps: (row: Row) => ({ disabled: row.emailSentAt !== null }),
        }}
        loading={loading}
        dataSource={rows}
        columns={columns}
        size="small"
        scroll={{ x: 1800 }}
        // Paging is handled in onChange below, in one place: two handlers racing over the same
        // state is what broke it.
        pagination={{
          current: page,
          pageSize: perPage,
          total,
          showSizeChanger: false,
        }}
        // One handler for the whole table, guarded on what actually happened. antd fires this for
        // every change, paging included, so resetting the page here unconditionally pinned the
        // table to page one: the click moved to page 2 and this put it straight back.
        onChange={(nextPagination, _filters, sorter, extra) => {
          setOpenRow(null);
          if (extra?.action === 'paginate') {
            setPage(nextPagination.current ?? 1);

            return;
          }
          if (extra?.action !== 'sort') {
            return;
          }
          const next = Array.isArray(sorter) ? sorter[0] : sorter;
          const direction = sortParam(next?.order as string | undefined);
          // antd copies columnKey straight from column.key and leaves it undefined when the
          // column has none, so dataIndex is the fallback. Sending an empty key sorted nothing
          // and, worse, left the arrow dark: the next click recomputed the same state and the
          // column looked dead after one press.
          const key = String(next?.columnKey ?? next?.field ?? '');
          setSortBy(direction && key ? key : undefined);
          setSortDir(direction && key ? direction : undefined);
          // A reordered list makes page 12 meaningless, so sorting starts again from the top.
          setPage(1);
        }}
      />
    </div>
  );
};

export default PricingBatchPage;
