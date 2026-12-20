import AppContext from '@/pages/app/context';
import {
  faArrowUpRightFromSquare,
  faChevronLeft,
  faChevronRight,
  faMagnifyingGlass,
  faRotate,
  faSliders,
  faSort,
  faSortDown,
  faSortUp,
  faClockRotateLeft,
  faTriangleExclamation,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { faFileExcel, faFilePdf } from '@fortawesome/free-regular-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Tooltip } from 'antd';
import moment from 'moment';
import { usePayrollMonth } from '../usePayrollMonth';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import {
  Avatar,
  avatarColor,
  Bar,
  BarFill,
  Btn,
  Card,
  CardHead,
  DateField,
  DateFieldIcon,
  Divider,
  Field,
  FieldLabel,
  GridRow,
  IconBtn,
  Inline,
  Overline,
  PageTitle,
  Pill,
  Segmented,
  Stack,
  Toggle,
  ToggleRow,
} from '../components/ui';
import { EMPTY, HoursFormat, formatHours, formatSignedHours, useHoursFormat } from '../format';
import {
  BalanceDetailsResponse,
  BalanceResponse,
  BalanceRow,
  getHoursBalance,
  getHoursBalanceDetails,
  getHoursBalanceExcel,
  getHoursBalancePdf,
  refreshHoursBalance,
} from '../api/hoursBalance';

const PREVIEW_TEMPLATE = '1.9fr 1.2fr 1.1fr 1.2fr 0.9fr 1.2fr 1.1fr 24px';
const DETAIL_TEMPLATE = '1.7fr 1fr repeat(9, 0.9fr)';

const Layout = styled.div`
  display: flex;
  align-items: stretch;
  gap: 24px;

  @media screen and (max-width: 1400px) {
    flex-direction: column;
  }
`;

const Sidebar = styled(Card)`
  width: 308px;
  flex: none;
  padding: 20px;
  align-self: flex-start;
  display: flex;
  flex-direction: column;
  gap: 20px;

  /*
   * Le panneau reste sous la main pendant qu'on descend le tableau : changer la
   * date ou le format n'oblige plus a remonter. 66px = l'entete de l'app plus une
   * respiration, et le panneau defile en interne s'il devient plus haut que
   * l'ecran.
   */
  position: sticky;
  top: calc(66px + var(--v4-banner, 0px));
  max-height: calc(100vh - 82px - var(--v4-banner, 0px));
  overflow-y: auto;

  @media screen and (max-width: 1400px) {
    width: 100%;
    position: static;
    max-height: none;
    overflow: visible;
  }
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;

  .titles {
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: none;
  }

  .search {
    flex: 1 1 220px;
    min-width: 200px;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 40px;
    padding: 0 14px;
    border: 1px solid var(--border-2);
    border-radius: 12px;
    background: #fff;
    color: var(--shy-grey-300);
    font-size: 13px;
    font-weight: 300;

    input {
      flex: 1;
      border: none;
      outline: none;
      font: inherit;
      color: var(--fg-1);
      background: transparent;
    }

    /* Vider la recherche sans avoir a selectionner le texte. */
    .clear {
      display: flex;
      align-items: center;
      padding: 0;
      border: none;
      background: none;
      cursor: pointer;
      font-size: 12px;
      color: var(--shy-grey-300);

      &:hover {
        color: var(--fg-1);
      }
    }
  }
`;

const Person = styled.button`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 0;
  border: none;
  background: none;
  text-align: left;
  cursor: pointer;
  font: inherit;
  color: inherit;

  .name {
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .role {
    font-size: 11px;
    color: var(--fg-2);
  }

  /* Le lien vers la fiche, qui reste la source de verite du compteur. */
  .go {
    opacity: 0;
    font-size: 10px;
    color: var(--shy-green-dark);
  }

  &:hover .go {
    opacity: 1;
  }
`;

const Counter = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;

  .value {
    font-weight: 600;
  }

  .pending {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
  }
`;

const Note = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 22px;
  background: var(--shy-grey-50);
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-2);
`;

const PeriodRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--shy-grey-50);
  font-size: 12px;
  font-weight: 300;

  strong {
    font-weight: 600;
    color: var(--shy-green-dark);
  }
`;

const DateInput = styled.input`
  border: none;
  outline: none;
  font: inherit;
  color: var(--fg-1);
  background: transparent;
  width: 100%;
`;

const MonthNav = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--border-2);
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  text-transform: capitalize;

  button {
    display: flex;
    align-items: center;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
    font-size: 11px;
    color: var(--fg-2);

    &:hover {
      color: var(--fg-1);
    }
  }
`;

const SortButton = styled.button<{ align?: 'right' }>`
  display: flex;
  align-items: center;
  justify-content: ${({ align }) => (align === 'right' ? 'flex-end' : 'flex-start')};
  gap: 6px;
  width: 100%;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  color: inherit;

  .caret {
    font-size: 9px;
    opacity: 0.35;
  }

  &.active .caret {
    opacity: 1;
    color: var(--shy-green-dark);
  }

  &:hover .caret {
    opacity: 1;
  }
`;

type SortColumn = 'name' | 'counter' | 'basis' | 'rule' | 'periodEnd' | 'remaining' | 'delta';

interface SortState {
  column: SortColumn | null;
  direction: 'asc' | 'desc';
}

/** Premier clic : le sens le plus parlant pour la colonne. */
const FIRST_DIRECTION: Record<SortColumn, 'asc' | 'desc'> = {
  name: 'asc',
  counter: 'desc',
  basis: 'asc',
  rule: 'asc',
  periodEnd: 'asc',
  remaining: 'asc',
  delta: 'desc',
};

const SortHeader: React.FC<{
  label: string;
  column: SortColumn;
  sort: SortState;
  onSort: (column: SortColumn) => void;
  align?: 'right';
  /** Ce que la colonne veut dire, et d'ou sort son chiffre. */
  hint: string;
}> = ({ label, column, sort, onSort, align, hint }) => {
  const active = sort.column === column;

  return (
    <Tooltip title={hint}>
      <SortButton type="button" align={align} className={active ? 'active' : ''} onClick={() => onSort(column)}>
        {label}
        <FontAwesomeIcon
          className="caret"
          icon={active ? (sort.direction === 'asc' ? faSortUp : faSortDown) : faSort}
        />
      </SortButton>
    </Tooltip>
  );
};

/** En-tete du tableau de detail : pas de tri, mais la meme explication au survol. */
const HeadCell: React.FC<{ hint: string; align?: 'right'; children: React.ReactNode }> = ({
  hint,
  align,
  children,
}) => (
  <Tooltip title={hint}>
    <div className={align === 'right' ? 'right' : undefined}>{children}</div>
  </Tooltip>
);

/**
 * Les heures que le compteur additionne. Meme vocabulaire que la fiche, sinon la
 * page et le reglage ne se reconnaissent plus.
 */
const BASIS_LABELS: Record<string, string> = {
  planning: 'payroll.hours-balance.basis-planning',
  clocking: 'payroll.hours-balance.basis-clocking',
  plan_clock: 'payroll.hours-balance.basis-plan-clock',
};

/** Une couleur par base : la difference se voit sans lire. */
const BASIS_TONES: Record<string, 'info' | 'purple' | 'warning' | 'neutral'> = {
  planning: 'info',
  clocking: 'purple',
  plan_clock: 'warning',
};

/**
 * En base "planifie / pointe", le compteur compare directement les deux : il n'y
 * a aucune reference contractuelle a afficher, et repeter la base dans la
 * colonne Regle donnait l'impression d'un doublon.
 */
const HAS_NO_RULE = (source: string) => source === 'plan_clock';

/** Largeur de la jauge : bornee pour que les gros ecarts restent lisibles. */
const barWidth = (counter: number) => Math.min(100, (Math.abs(counter) / 35) * 100);

/**
 * Valeur triable d'une ligne. Les compteurs pas encore calcules valent null et
 * sont toujours renvoyes en fin de liste, quel que soit le sens : un "a calculer"
 * en tete de tableau ferait croire a un extreme.
 */
const sortValue = (row: BalanceRow, column: SortColumn): string | number | null => {
  switch (column) {
    case 'name':
      return row.name.toLocaleLowerCase();
    case 'counter':
      return row.counterHours;
    case 'basis':
      return row.counterBasis;
    case 'rule':
      return row.counterSource;
    case 'periodEnd':
      return row.periodEnd;
    case 'remaining':
      return row.remainingWeeks * 7 + row.remainingDays;
    case 'delta':
      return row.weeklyDeltaHours;
    default:
      return null;
  }
};

const sortRows = (rows: BalanceRow[], sort: SortState): BalanceRow[] => {
  if (!sort.column) return rows;

  const column = sort.column;
  const factor = sort.direction === 'asc' ? 1 : -1;

  return [...rows].sort((left, right) => {
    const leftValue = sortValue(left, column);
    const rightValue = sortValue(right, column);

    if (leftValue === null && rightValue === null) return 0;
    if (leftValue === null) return 1;
    if (rightValue === null) return -1;

    if (typeof leftValue === 'string' || typeof rightValue === 'string') {
      return String(leftValue).localeCompare(String(rightValue)) * factor;
    }

    return (leftValue - rightValue) * factor;
  });
};

const remainingLabel = (t: TFunction, row: BalanceRow) => {
  if (row.remainingWeeks <= 0 && row.remainingDays <= 0) return EMPTY;

  const weeks =
    row.remainingWeeks > 0
      ? t(row.remainingWeeks > 1 ? 'payroll.hours-balance.weeks-many' : 'payroll.hours-balance.weeks-one', {
          count: row.remainingWeeks,
        })
      : '';
  const days =
    row.remainingDays > 0
      ? t(row.remainingDays > 1 ? 'payroll.hours-balance.days-many' : 'payroll.hours-balance.days-one', {
          count: row.remainingDays,
        })
      : '';

  return [weeks, days].filter(Boolean).join(t('payroll.hours-balance.and'));
};

const HoursBalanceScreen: React.FC = () => {
  const {
    state: { activeDepartmentId, users },
  } = useContext(AppContext);
  const history = useHistory();
  const { t } = useTranslation();
  /** La photo du collaborateur quand le compte en a une : la pastille de couleur sinon. */
  const photos = useMemo(
    () =>
      users.reduce<Record<string, string>>((map, user) => {
        if (user.recordId && user.picture) {
          map[String(user.recordId)] = user.picture;
        }
        return map;
      }, {}),
    [users],
  );

  /**
   * Libelle de la regle, avec les memes mots que le reglage de la fiche
   * (Statut > Base de calcul des heures supplementaires).
   */
  const ruleLabel = (source: string) => {
    if (!source || source === 'planning_default' || source === 'clocking_default') {
      return t('payroll.hours-balance.rule-default');
    }

    const key = `GLOBAL.COUNTER_HOURS_SOURCE_OPTIONS.${source}`;
    const label = t(key);

    return label === key ? source : label;
  };

  const [format, setFormat] = useHoursFormat();
  const [activeContractsOnly, setActiveContractsOnly] = useState(true);
  /**
   * Ne garder que ceux dont la fiche dit qu'on compte leurs heures
   * supplementaires. Un etudiant, un flexi ou quelqu'un que paye une agence n'a
   * pas de reference contractuelle a comparer : son zero encombrait la lecture.
   * Le filtre se leve d'un clic, rien n'est cache pour de bon.
   */
  const [countingOnly, setCountingOnly] = useState(true);
  const [date, setDate] = useState(() => moment().format('YYYY-MM-DD'));
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [data, setData] = useState<BalanceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortState>({ column: null, direction: 'desc' });
  const [month, setMonth] = usePayrollMonth(() => moment().format('YYYY-MM'));
  const [details, setDetails] = useState<BalanceDetailsResponse | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search), 350);

    return () => clearTimeout(timeout);
  }, [search]);

  const load = () => {
    if (!activeDepartmentId) return;

    setLoading(true);
    setError(null);
    getHoursBalance({ date, search: debouncedSearch, activeContractsOnly, countingOnly })
      .then(setData)
      .catch(() => setError(t('payroll.hours-balance.error-load')))
      .finally(() => setLoading(false));
  };

  useEffect(load, [activeDepartmentId, date, debouncedSearch, activeContractsOnly, countingOnly]);

  /** Le detail est charge a part : une lecture de fiche par personne, plus lente. */
  useEffect(() => {
    if (!activeDepartmentId) return;

    setDetailsLoading(true);
    getHoursBalanceDetails(month, { search: debouncedSearch, activeContractsOnly, countingOnly })
      .then(setDetails)
      .catch(() => setDetails(null))
      .finally(() => setDetailsLoading(false));
  }, [activeDepartmentId, month, debouncedSearch, activeContractsOnly, countingOnly]);

  /** Le mois suit la date de reference tant qu'on ne l'a pas deplace a la main. */
  useEffect(() => setMonth(moment(date).format('YYYY-MM')), [date]);

  /**
   * Le rafraichissement materialise les compteurs manquants par paquets : on
   * rappelle jusqu'a ce qu'il n'en reste plus, puis on relit la page.
   */
  const onRefresh = async () => {
    if (refreshing || !activeDepartmentId) return;

    setRefreshing(true);
    try {
      let remaining = 1;
      let guard = 0;
      while (remaining > 0 && guard < 20) {
        const result = await refreshHoursBalance({ date, activeContractsOnly, countingOnly });
        remaining = result.remaining;
        guard += 1;
      }
      load();
    } catch (exception) {
      setError(t('payroll.hours-balance.error-refresh'));
    } finally {
      setRefreshing(false);
    }
  };

  /** Ce qui a filtre l'ecran : le fichier doit rendre ce qu'on lit, pas autre chose. */
  const exportQuery = () => ({
    date,
    month,
    search: debouncedSearch,
    activeContractsOnly,
    countingOnly,
    format,
    sort: sort.column,
    direction: sort.direction,
  });

  /**
   * Le PDF s'ouvre dans un onglet. Le jeton d'authentification ne voyage pas dans
   * une barre d'adresse : on recupere le fichier puis on ouvre l'objet local.
   */
  const onPdf = async () => {
    if (exporting) return;

    setExporting('pdf');
    setError(null);
    try {
      const blob = await getHoursBalancePdf(exportQuery());
      const opened = window.open(URL.createObjectURL(blob), '_blank');

      if (!opened) {
        setError(t('payroll.hours-balance.error-pdf-blocked'));
      }
    } catch (exception) {
      setError(t('payroll.hours-balance.error-pdf'));
    } finally {
      setExporting(null);
    }
  };

  const onExcel = async () => {
    if (exporting) return;

    setExporting('excel');
    setError(null);
    try {
      const blob = await getHoursBalanceExcel(exportQuery());
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `balance-heures-${month}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (exception) {
      setError(t('payroll.hours-balance.error-excel'));
    } finally {
      setExporting(null);
    }
  };

  /**
   * Tri en local : la reponse contient toutes les lignes de l'etablissement, et
   * l'ordre par defaut du serveur (alertes puis plus gros ecarts) reste celui de
   * l'arrivee sur la page.
   */
  const onSort = (column: SortColumn) => {
    setSort((previous) => {
      if (previous.column !== column) {
        return { column, direction: FIRST_DIRECTION[column] };
      }

      // Troisieme clic : on rend la main a l'ordre du serveur.
      return previous.direction === FIRST_DIRECTION[column]
        ? { column, direction: previous.direction === 'asc' ? 'desc' : 'asc' }
        : { column: null, direction: 'desc' };
    });
  };

  const rows = useMemo(() => sortRows(data?.rows ?? [], sort), [data, sort]);
  const detailRows = details?.rows ?? [];
  const alertHours = data?.alertHours ?? 30;
  const period = useMemo(
    () =>
      data
        ? `${moment(data.period.start).format('DD/MM/YYYY')} → ${moment(data.period.end).format('DD/MM/YYYY')}`
        : null,
    [data],
  );

  return (
    <Layout>
      <Stack>
        <Toolbar>
          <div className="titles">
            <PageTitle>{t('payroll.hours-balance.title')}</PageTitle>
          </div>
          <div className="search">
            <FontAwesomeIcon icon={faMagnifyingGlass} style={{ fontSize: 12 }} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('payroll.hours-balance.search-placeholder')}
            />
            {search !== '' && (
              <button type="button" className="clear" onClick={() => setSearch('')} title={t('payroll.hours-balance.clear-search')}>
                <FontAwesomeIcon icon={faXmark} />
              </button>
            )}
          </div>
          <Segmented<HoursFormat>
            value={format}
            onChange={setFormat}
            options={[
              { value: 'decimal', label: '7,60' },
              { value: 'clock', label: '7:36' },
            ]}
          />
          <Tooltip title={t('payroll.hours-balance.pdf-tooltip')}>
            <IconBtn type="button" onClick={onPdf} disabled={exporting !== null}>
              <FontAwesomeIcon icon={faFilePdf} spin={exporting === 'pdf'} />
            </IconBtn>
          </Tooltip>
          <Tooltip title={t('payroll.hours-balance.excel-tooltip')}>
            <IconBtn type="button" onClick={onExcel} disabled={exporting !== null}>
              <FontAwesomeIcon icon={faFileExcel} spin={exporting === 'excel'} />
            </IconBtn>
          </Tooltip>
          <Btn type="button" variant="primary" onClick={onRefresh} disabled={refreshing}>
            <FontAwesomeIcon icon={faRotate} style={{ fontSize: 11 }} spin={refreshing} />
            {refreshing ? t('payroll.hours-balance.calculating') : t('payroll.hours-balance.refresh')}
          </Btn>
        </Toolbar>

        <Card>
          <CardHead>
            <Inline gap={8}>
              <FontAwesomeIcon icon={faSliders} style={{ fontSize: 12, color: 'var(--fg-2)' }} />
              <span style={{ fontSize: 15, fontWeight: 600 }}>{t('payroll.hours-balance.overview')}</span>
              <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
                ·{' '}
                {t(
                  rows.length > 1
                    ? 'payroll.hours-balance.employees-many'
                    : 'payroll.hours-balance.employees-one',
                  { count: rows.length },
                )}
              </span>
              {data && data.notCounted > 0 && (
                <button
                  type="button"
                  onClick={() => setCountingOnly(false)}
                  style={{
                    border: 'none',
                    background: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 300,
                    color: 'var(--fg-2)',
                    textDecoration: 'underline',
                  }}
                >
                  ·{' '}
                  {t(
                    data.notCounted > 1
                      ? 'payroll.hours-balance.not-counted-many'
                      : 'payroll.hours-balance.not-counted-one',
                    { count: data.notCounted },
                  )}
                </button>
              )}
            </Inline>
            <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
              {t('payroll.hours-balance.state-at')}{' '}
              <strong style={{ fontWeight: 600, color: 'var(--fg-1)' }}>{moment(date).format('DD/MM/YYYY')}</strong>
              {data ? t('payroll.hours-balance.week-suffix', { week: data.week }) : ''}
            </span>
          </CardHead>

          {data && data.pending > 0 && (
            <Note>
              <span>
                {t(
                  data.pending > 1 ? 'payroll.hours-balance.pending-many' : 'payroll.hours-balance.pending-one',
                  { count: data.pending },
                )}
              </span>
              <Btn type="button" onClick={onRefresh} disabled={refreshing}>
                <FontAwesomeIcon icon={faRotate} style={{ fontSize: 11 }} spin={refreshing} />
                {t('payroll.hours-balance.compute')}
              </Btn>
            </Note>
          )}

          <GridRow template={PREVIEW_TEMPLATE} head>
            <SortHeader
              label={t('payroll.hours-balance.col-employee')}
              column="name"
              sort={sort}
              onSort={onSort}
              hint={t('payroll.hours-balance.hint-employee')}
            />
            <SortHeader
              label={t('payroll.hours-balance.col-counter')}
              column="counter"
              sort={sort}
              onSort={onSort}
              hint={t('payroll.hours-balance.hint-counter')}
            />
            <SortHeader
              label={t('payroll.hours-balance.col-basis')}
              column="basis"
              sort={sort}
              onSort={onSort}
              hint={t('payroll.hours-balance.hint-basis')}
            />
            <SortHeader
              label={t('payroll.hours-balance.col-rule')}
              column="rule"
              sort={sort}
              onSort={onSort}
              hint={t('payroll.hours-balance.hint-rule')}
            />
            <SortHeader
              label={t('payroll.hours-balance.col-period-end')}
              column="periodEnd"
              sort={sort}
              onSort={onSort}
              hint={t('payroll.hours-balance.hint-period-end')}
            />
            <SortHeader
              label={t('payroll.hours-balance.col-remaining')}
              column="remaining"
              sort={sort}
              onSort={onSort}
              hint={t('payroll.hours-balance.hint-remaining')}
            />
            <SortHeader
              label={t('payroll.hours-balance.col-delta')}
              column="delta"
              sort={sort}
              onSort={onSort}
              align="right"
              hint={t('payroll.hours-balance.hint-delta')}
            />
            <div />
          </GridRow>

          {loading && rows.length === 0 && (
            <Note>
              <span>{t('payroll.hours-balance.loading-counters')}</span>
            </Note>
          )}

          {!loading && rows.length === 0 && (
            <Note>
              <span>{error ?? t('payroll.hours-balance.no-match')}</span>
            </Note>
          )}

          {rows.map((row) => {
            const counter = row.counterHours;
            const negative = counter !== null && counter < 0;

            return (
              <GridRow key={row.recordId} template={PREVIEW_TEMPLATE} tone={row.alert ? 'danger' : undefined}>
                <Person
                  type="button"
                  onClick={() => history.push(`/app/team/collaborators/${row.recordId}/counters/extra-hours`)}
                  title={t('payroll.hours-balance.open-counter')}
                >
                  <Avatar size={32} color={avatarColor(row.recordId)} src={photos[String(row.recordId)]}>
                    {row.initials}
                  </Avatar>
                  <Stack gap={2}>
                    <span className="name">{row.name}</span>
                    <span className="role">{row.statusName ?? EMPTY}</span>
                  </Stack>
                  <FontAwesomeIcon className="go" icon={faArrowUpRightFromSquare} />
                </Person>
                <Counter>
                  {counter === null ? (
                    <span className="pending">{t('payroll.hours-balance.to-compute')}</span>
                  ) : (
                    <>
                      <span className="value" style={{ color: negative ? 'var(--status-red)' : 'var(--fg-1)' }}>
                        {formatSignedHours(counter, format)}
                        {row.origin === 'stored' && (
                          <Tooltip
                            title={t('payroll.hours-balance.stored-origin', {
                              stamp: row.updatedAt
                                ? t('payroll.hours-balance.stored-origin-date', {
                                    date: moment(row.updatedAt).format('DD/MM/YYYY'),
                                  })
                                : '',
                            })}
                          >
                            <FontAwesomeIcon
                              icon={faClockRotateLeft}
                              style={{ fontSize: 10, marginLeft: 5, color: 'var(--fg-2)' }}
                            />
                          </Tooltip>
                        )}
                        {row.alert && (
                          <Tooltip
                            title={t('payroll.hours-balance.alert-tooltip', {
                              hours: alertHours,
                              date: moment(row.periodEnd).format('DD/MM/YYYY'),
                            })}
                          >
                            <FontAwesomeIcon icon={faTriangleExclamation} style={{ fontSize: 10, marginLeft: 5 }} />
                          </Tooltip>
                        )}
                      </span>
                      <Bar style={{ width: 120, height: 4 }}>
                        <BarFill width={barWidth(counter)} color={negative ? 'var(--status-red)' : 'var(--accent)'} />
                      </Bar>
                    </>
                  )}
                </Counter>
                <div>
                  <Pill tone={BASIS_TONES[row.counterBasis] ?? 'neutral'}>
                    {BASIS_LABELS[row.counterBasis] ? t(BASIS_LABELS[row.counterBasis]) : row.counterBasis}
                  </Pill>
                </div>
                <div>
                  {HAS_NO_RULE(row.counterSource) ? (
                    <Tooltip title={t('payroll.hours-balance.no-rule-tooltip')}>
                      <Pill tone="outline">{t('payroll.hours-balance.no-rule-pill')}</Pill>
                    </Tooltip>
                  ) : (
                    <Pill tone="outline">{ruleLabel(row.counterSource)}</Pill>
                  )}
                </div>
                <div>{moment(row.periodEnd).format('DD/MM/YYYY')}</div>
                <div>{remainingLabel(t, row)}</div>
                <div className="right" style={{ fontWeight: 600 }}>
                  {row.weeklyDeltaHours === null ? EMPTY : formatHours(row.weeklyDeltaHours, format)}
                </div>
                <div />
              </GridRow>
            );
          })}
        </Card>

        {/*
         * Detail du mois : les memes journees que la fiche, coupees au mois civil.
         * Aucune colonne n'est recalculee ici, sinon la page finirait par
         * contredire la fiche qu'elle est censee resumer.
         */}
        <Card>
          <CardHead>
            <Inline gap={16}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{t('payroll.hours-balance.details')}</span>
              <MonthNav>
                <button type="button" onClick={() => setMonth(moment(month).subtract(1, 'month').format('YYYY-MM'))}>
                  <FontAwesomeIcon icon={faChevronLeft} />
                </button>
                <span>{moment(month).format('MMMM YYYY')}</span>
                <button type="button" onClick={() => setMonth(moment(month).add(1, 'month').format('YYYY-MM'))}>
                  <FontAwesomeIcon icon={faChevronRight} />
                </button>
              </MonthNav>
            </Inline>
            <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
              {t('payroll.hours-balance.details-subtitle')}
            </span>
          </CardHead>

          <GridRow template={DETAIL_TEMPLATE} head>
            <HeadCell hint={t('payroll.hours-balance.detail-hint-employee')}>
              {t('payroll.hours-balance.col-employee')}
            </HeadCell>
            <HeadCell hint={t('payroll.hours-balance.detail-hint-basis')}>
              {t('payroll.hours-balance.col-basis')}
            </HeadCell>
            <HeadCell
              align="right"
              hint={t('payroll.hours-balance.detail-hint-clocked')}
            >
              {t('payroll.hours-balance.basis-clocking')}
            </HeadCell>
            <HeadCell align="right" hint={t('payroll.hours-balance.detail-hint-planned')}>
              {t('payroll.hours-balance.basis-planning')}
            </HeadCell>
            <HeadCell
              align="right"
              hint={t('payroll.hours-balance.detail-hint-absences')}
            >
              {t('payroll.hours-balance.col-absences')}
            </HeadCell>
            <HeadCell align="right" hint={t('payroll.hours-balance.detail-hint-holidays')}>
              {t('payroll.hours-balance.col-holidays')}
            </HeadCell>
            <HeadCell
              align="right"
              hint={t('payroll.hours-balance.detail-hint-holidays-worked')}
            >
              {t('payroll.hours-balance.col-holidays-worked')}
            </HeadCell>
            <HeadCell align="right" hint={t('payroll.hours-balance.detail-hint-contract')}>
              {t('payroll.hours-balance.col-contract')}
            </HeadCell>
            <HeadCell align="right" hint={t('payroll.hours-balance.detail-hint-recovered')}>
              {t('payroll.hours-balance.col-recovered')}
            </HeadCell>
            <HeadCell
              align="right"
              hint={t('payroll.hours-balance.detail-hint-overtime')}
            >
              {t('payroll.hours-balance.col-overtime')}
            </HeadCell>
            <HeadCell
              align="right"
              hint={t('payroll.hours-balance.detail-hint-overtime-previous')}
            >
              {t('payroll.hours-balance.col-overtime-previous')}
            </HeadCell>
          </GridRow>

          {detailsLoading && detailRows.length === 0 && (
            <Note>
              <span>{t('payroll.hours-balance.loading-month')}</span>
            </Note>
          )}

          {!detailsLoading && detailRows.length === 0 && (
            <Note>
              <span>{t('payroll.hours-balance.no-details')}</span>
            </Note>
          )}

          {detailRows.map((row) => (
            <GridRow key={row.recordId} template={DETAIL_TEMPLATE}>
              <Person
                type="button"
                onClick={() => history.push(`/app/team/collaborators/${row.recordId}/counters/extra-hours`)}
                title={t('payroll.hours-balance.open-counter')}
              >
                <Avatar size={26} color={avatarColor(row.recordId)} src={photos[String(row.recordId)]}>
                  {row.initials}
                </Avatar>
                <span className="name">{row.name}</span>
              </Person>
              <Tooltip
                title={
                  HAS_NO_RULE(row.counterSource)
                    ? t('payroll.hours-balance.no-rule-short')
                    : ruleLabel(row.counterSource)
                }
              >
                <div>
                  <Pill tone={BASIS_TONES[row.counterBasis] ?? 'neutral'}>
                    {BASIS_LABELS[row.counterBasis] ? t(BASIS_LABELS[row.counterBasis]) : row.counterBasis}
                  </Pill>
                </div>
              </Tooltip>
              <div className="right">{formatHours(row.clocked, format)}</div>
              <div className="right">{formatHours(row.planned, format)}</div>
              <div className="right">{formatHours(row.absences, format)}</div>
              <div className={`right ${row.holidays === 0 ? 'dim' : ''}`}>{formatHours(row.holidays, format)}</div>
              <div className={`right ${row.holidaysWorked === 0 ? 'dim' : ''}`}>
                {formatHours(row.holidaysWorked, format)}
              </div>
              <div className="right">{formatHours(row.contract, format)}</div>
              <div className={`right ${row.recovered === 0 ? 'dim' : ''}`}>{formatHours(row.recovered, format)}</div>
              <div
                className={`right ${row.overtime === 0 ? 'dim' : ''}`}
                style={row.overtime !== 0 ? { fontWeight: 600 } : undefined}
              >
                {formatHours(row.overtime, format)}
              </div>
              <div className="right" style={{ color: 'var(--fg-2)' }}>
                {row.previousClosing === null ? EMPTY : formatHours(row.previousClosing, format)}
              </div>
            </GridRow>
          ))}

          {details && details.truncated > 0 && (
            <Note>
              <span>
                {t(
                  details.truncated > 1
                    ? 'payroll.hours-balance.truncated-many'
                    : 'payroll.hours-balance.truncated-one',
                  { count: details.truncated },
                )}
              </span>
            </Note>
          )}
        </Card>
      </Stack>

      <Sidebar>
        <Inline gap={12} style={{ justifyContent: 'space-between' }}>
          <Overline>{t('payroll.hours-balance.settings')}</Overline>
          <FontAwesomeIcon icon={faSliders} style={{ fontSize: 13, color: 'var(--fg-2)' }} />
        </Inline>

        <ToggleRow>
          <span style={{ fontWeight: 600 }}>{t('payroll.hours-balance.in-decimals')}</span>
          <Toggle
            on={format === 'decimal'}
            onClick={() => setFormat(format === 'decimal' ? 'clock' : 'decimal')}
            label={t('payroll.hours-balance.show-decimals')}
          />
        </ToggleRow>

        <Divider />

        <Field>
          <FieldLabel>{t('payroll.hours-balance.state-on-date')}</FieldLabel>
          <DateField>
            <DateInput type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            <DateFieldIcon />
          </DateField>
        </Field>

        <ToggleRow>
          <span style={{ maxWidth: 190 }}>{t('payroll.hours-balance.active-contracts-only')}</span>
          <Toggle
            on={activeContractsOnly}
            onClick={() => setActiveContractsOnly((previous) => !previous)}
            label={t('payroll.hours-balance.active-contracts-only')}
          />
        </ToggleRow>

        <ToggleRow>
          <span style={{ maxWidth: 190 }}>{t('payroll.hours-balance.counting-only')}</span>
          <Toggle
            on={countingOnly}
            onClick={() => setCountingOnly((previous) => !previous)}
            label={t('payroll.hours-balance.counting-only')}
          />
        </ToggleRow>

        <Divider />

        {/*
         * Pas de filtre etablissement ni departement : le compteur est tenu par
         * etablissement, la page suit donc celui qui est actif dans l'entete.
         * Melanger deux etablissements ici donnerait un total qui n'existe dans
         * aucune fiche collaborateur.
         */}
        <Inline style={{ justifyContent: 'space-between' }}>
          <span style={{ fontSize: 12, fontWeight: 600 }}>{t('payroll.hours-balance.reference-period')}</span>
        </Inline>
        <PeriodRow>
          <span>{period ?? EMPTY}</span>
          <strong>{t('payroll.hours-balance.calendar-year')}</strong>
        </PeriodRow>

        <Btn
          type="button"
          style={{ height: 40, borderRadius: 12, justifyContent: 'center', width: '100%' }}
          onClick={() => {
            setDate(moment().format('YYYY-MM-DD'));
            setSearch('');
            setActiveContractsOnly(true);
            setCountingOnly(true);
          }}
        >
          {t('payroll.hours-balance.reset-filters')}
        </Btn>
      </Sidebar>
    </Layout>
  );
};

export default HoursBalanceScreen;
