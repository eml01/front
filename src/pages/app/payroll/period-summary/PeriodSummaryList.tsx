import { on } from '@/events/bus';
import { useAppState } from '@/hooks/use-app-state';
import { IHrSheet } from '@/pages/app/reports/hr-sheets';
import { useMassInvalidateTimesheets, useMassValidateTimesheets } from '@/pages/app/reports/hr-sheets/hooks';
import { HrSheetBroadcastEvent } from '@/pages/app/reports/hr-sheets/types';
import { faEye, faFileExcel, faFileLines, faUser } from '@fortawesome/free-regular-svg-icons';
import {
  faCheck,
  faEyeSlash,
  faSort,
  faSortDown,
  faSortUp,
  faTriangleExclamation,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Modal, Spin, message } from 'antd';
import moment, { Moment } from 'moment';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import {
  Avatar,
  avatarColor,
  Btn,
  Card,
  Check,
  GridRow,
  Inline,
  LinkBtn,
  MonthStepper,
  MultiSelectField,
  PageHead,
  PageSubtitle,
  PageTitle,
  Pill,
  SearchField,
  SelectField,
  Stack,
} from '../components/ui';
import { EMPTY, formatHours, formatStamp } from '../format';
import ExportLaunchModal from '../components/ExportLaunchModal';
import { periodSummaryDetailUrl } from '.';

// La colonne d'etat porte deux tags (validee + base de validation) : elle a
// besoin de plus de place que dans le design d'origine.
const TEMPLATE = '32px 1.8fr 0.9fr 0.8fr 0.8fr 0.8fr 1.6fr 60px';

/**
 * Preferences de l'ecran, gardees en localStorage : un client qui masque des
 * categories qui ne partent pas en paie ne doit pas refaire le geste chaque
 * mois. Les categories sont propres a l'etablissement, le tri est global.
 */
const HIDDEN_CATEGORIES_KEY = (departmentId?: string) => `payroll:period-summary:hidden-categories:${departmentId}`;
const SORT_KEY = 'payroll:period-summary:sort';

const readStored = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch (error) {
    return fallback;
  }
};

/**
 * Base de calcul de la fiche. Elle vaut pour toute fiche, validee ou non :
 * l'API la resout en cascade (validation, choix manuel du client, contrat,
 * categorie, defaut de l'etablissement). L'afficher partout evite d'avoir a
 * ouvrir la fiche pour savoir sur quoi elle sera calculee.
 */
const CALC_BASE: Record<string, { label: string; hint: string }> = {
  PLANNED: {
    label: 'payroll.period-summary.base-planned',
    hint: 'payroll.period-summary.base-planned-hint',
  },
  CLOCKIN: {
    label: 'payroll.period-summary.base-clocked',
    hint: 'payroll.period-summary.base-clocked-hint',
  },
};

const initials = (sheet: IHrSheet) =>
  `${(sheet.firstName || '').charAt(0)}${(sheet.lastName || '').charAt(0)}`.toUpperCase() || '?';

const FilterBar = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;

  .search {
    flex: 1;
    min-width: 220px;
  }
`;

const BulkBar = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 20px;
  border-radius: 14px;
  background: var(--shy-green-dark);
  color: #fff;
  flex-wrap: wrap;

  .mark {
    width: 26px;
    height: 26px;
    flex: none;
    border-radius: 7px;
    background: var(--accent);
    color: var(--shy-grey-900);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
  }

  .label {
    font-size: 13px;
    font-weight: 600;
    flex: 1;
  }

  .clear {
    background: none;
    border: none;
    font-size: 12px;
    font-weight: 300;
    color: rgba(255, 255, 255, 0.7);
    cursor: pointer;

    &:hover {
      color: #fff;
    }
  }
`;

const Row = styled(GridRow)`
  cursor: pointer;

  /* Assombrit la ligne sans ecraser sa teinte (validee, selectionnee...). */
  &:hover {
    box-shadow: inset 0 0 0 9999px rgba(31, 44, 61, 0.02);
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
  font: inherit;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: inherit;
  cursor: pointer;

  &:hover {
    color: var(--fg-1);
  }

  svg {
    font-size: 9px;
  }
`;

const Person = styled.div`
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;

  .name {
    /* Un bouton, pas un lien : il ouvre un choix. Il garde l'allure du lien qu'il
       remplace, sinon la colonne change de dessin pour rien. */
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    text-align: left;
    cursor: pointer;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--fg-1);

    &:hover {
      color: var(--shy-green-dark);
      text-decoration: underline;
    }
  }

  .role {
    font-size: 11px;
    color: var(--fg-2);
  }
`;

const RowActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 14px;
  color: var(--shy-green-dark);
  font-size: 12px;

  button {
    background: none;
    border: none;
    padding: 0;
    color: inherit;
    cursor: pointer;
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;

  .legend {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .warning {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }
`;

const ScopeBar = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 12px 16px;
  border: 1px solid var(--border-1);
  border-radius: 12px;
  background: #fff;
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-2);

  > svg {
    color: var(--shy-grey-300);
  }

  .label {
    font-weight: 600;
    color: var(--fg-1);
  }

  .chips {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    flex: 1;
  }

  .chips button {
    display: flex;
    align-items: center;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    cursor: pointer;
    opacity: 0.6;

    &:hover {
      opacity: 1;
    }
  }

  .hidden-count {
    max-width: 380px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
`;

/** Menu au clic droit : valider ou devalider sans quitter la liste. */
const ContextMenu = styled.div`
  position: fixed;
  z-index: 40;
  min-width: 210px;
  padding: 6px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid var(--border-1);
  box-shadow: 0 12px 32px rgba(31, 44, 61, 0.14);

  .who {
    padding: 8px 10px 6px;
    font-size: 11px;
    font-weight: 600;
    color: var(--fg-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 260px;
  }

  button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 8px 10px;
    border: none;
    border-radius: 8px;
    background: none;
    font-family: inherit;
    font-size: 13px;
    font-weight: 300;
    color: var(--fg-1);
    text-align: left;
    cursor: pointer;

    svg {
      width: 12px;
    }

    &:hover {
      background: var(--shy-grey-50);
    }

    &:disabled {
      color: var(--fg-3);
      cursor: default;

      &:hover {
        background: none;
      }
    }
  }
`;

const Empty = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 22px;
  font-size: 13px;
  font-weight: 300;
  color: var(--fg-2);
`;

interface SortState {
  key: SortKey;
  direction: 'asc' | 'desc';
}

const SortHeader: React.FC<{
  label: string;
  sortKey: SortKey;
  sort: SortState;
  onSort: (key: SortKey) => void;
  align?: 'right';
}> = ({ label, sortKey, sort, onSort, align }) => (
  <SortButton type="button" align={align} onClick={() => onSort(sortKey)}>
    {label}
    <FontAwesomeIcon
      icon={sort.key !== sortKey ? faSort : sort.direction === 'asc' ? faSortUp : faSortDown}
      style={{ color: sort.key === sortKey ? 'var(--shy-green-dark)' : 'var(--shy-grey-300)' }}
    />
  </SortButton>
);

/** Les compteurs du mois : en tete pour la vue d'ensemble, en pied pour lire le tableau. */
const Counters: React.FC<{
  validated: number;
  pending: number;
  withoutSsa: number;
  hidden: number;
  hiddenLabels: string[];
}> = ({ validated, pending, withoutSsa, hidden, hiddenLabels }) => {
  const { t } = useTranslation();

  return (
    <Inline gap={8} style={{ flexWrap: 'wrap' }}>
      <Pill tone="success">{t('payroll.period-summary.validated-count', { count: validated })}</Pill>
      {/* Non validee = non transmise : c'est un bloquant, il se lit en rouge. */}
      <Pill tone="danger">{t('payroll.period-summary.pending-count', { count: pending })}</Pill>
      {withoutSsa > 0 && (
        <Pill tone="danger">{t('payroll.period-summary.without-ssa-count', { count: withoutSsa })}</Pill>
      )}
      {hidden > 0 && (
        <Pill title={t('payroll.period-summary.hidden-title', { labels: hiddenLabels.join(', ') })}>
          {t(
            hidden > 1 ? 'payroll.period-summary.hidden-count-many' : 'payroll.period-summary.hidden-count-one',
            { count: hidden },
          )}
        </Pill>
      )}
    </Inline>
  );
};

interface Props {
  dataSource: IHrSheet[];
  allHrSheets: IHrSheet[];
  loading: boolean;
  datePickerValue: Moment;
  setDatePickerValue: React.Dispatch<React.SetStateAction<Moment>>;
  setHrSheets: React.Dispatch<React.SetStateAction<IHrSheet[]>>;
}

type StateFilter = 'all' | 'validated' | 'pending';
type SortKey = 'name' | 'ssaId' | 'hours' | 'clocking' | 'dayoffs' | 'state';

/** Valeur comparable par colonne : les heures se trient en nombre, le reste en texte. */
const sortValue = (sheet: IHrSheet, key: SortKey): string | number => {
  switch (key) {
    case 'ssaId':
      return Number(sheet.ssaId) || Number.MAX_SAFE_INTEGER;
    case 'hours':
      return Number(sheet.hours) || 0;
    case 'clocking':
      return Number(sheet.clocking) || 0;
    case 'dayoffs':
      return Number(sheet.dayoffs) || 0;
    case 'state':
      return sheet.validated ? 1 : 0;
    default:
      return `${sheet.lastName ?? ''} ${sheet.firstName ?? ''}`.toLowerCase();
  }
};

const PeriodSummaryList: React.FC<Props> = ({
  dataSource,
  loading,
  datePickerValue,
  setDatePickerValue,
  setHrSheets,
}) => {
  const { activeDepartmentId, activeDepartment, userCategories, users } = useAppState();
  const history = useHistory();
  const { t } = useTranslation();
  /** La photo du collaborateur quand le compte en a une : les initiales sinon. */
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

  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState<StateFilter>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [launchOpen, setLaunchOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; sheet: IHrSheet } | null>(null);
  /**
   * Le clic sur le nom : profil ou fiche de prestations.
   *
   * Le nom menait droit au profil, alors que depuis cet ecran on veut aussi bien
   * ouvrir la fiche du mois. Deux destinations legitimes, donc on demande, plutot
   * que d'en privilegier une. La ligne, elle, garde son comportement.
   */
  const [nameMenu, setNameMenu] = useState<{ x: number; y: number; sheet: IHrSheet } | null>(null);
  // On memorise les categories MASQUEES : une categorie creee plus tard reste
  // visible par defaut, au lieu de disparaitre silencieusement.
  const [hiddenCategories, setHiddenCategories] = useState<string[]>(() =>
    readStored<string[]>(HIDDEN_CATEGORIES_KEY(activeDepartmentId), []),
  );
  const [sort, setSort] = useState<SortState>(() => readStored<SortState>(SORT_KEY, { key: 'name', direction: 'asc' }));

  // Chaque etablissement a ses propres categories, donc ses propres masquages.
  useEffect(() => {
    setHiddenCategories(readStored<string[]>(HIDDEN_CATEGORIES_KEY(activeDepartmentId), []));
  }, [activeDepartmentId]);

  const updateHiddenCategories = (next: string[]) => {
    setHiddenCategories(next);
    localStorage.setItem(HIDDEN_CATEGORIES_KEY(activeDepartmentId), JSON.stringify(next));
  };

  const updateSort = (next: SortState) => {
    setSort(next);
    localStorage.setItem(SORT_KEY, JSON.stringify(next));
  };

  const { massValidateTimesheets, isLoading: isValidating } = useMassValidateTimesheets(() => {
    message.success(t('payroll.period-summary.validating-toast'));
    setSelectedIds([]);
  });

  const { massInvalidateTimesheets, isLoading: isInvalidating } = useMassInvalidateTimesheets(() => {
    message.success(t('payroll.period-summary.invalidating-toast'));
    setSelectedIds([]);
  });

  // La validation en masse tourne en tache de fond : les lignes se mettent a
  // jour sur l'evenement de broadcast, comme sur l'ecran Rapports.
  const latestFinishedAt = useRef<Record<string, string>>({});
  const updateSheetValidation = useCallback(
    (employeeId: string, validated: boolean, finishedAt: string) => {
      const previous = latestFinishedAt.current[employeeId];
      if (previous && finishedAt < previous) return;
      latestFinishedAt.current[employeeId] = finishedAt;
      setHrSheets((sheets) => sheets.map((sheet) => (sheet.recordId === employeeId ? { ...sheet, validated } : sheet)));
    },
    [setHrSheets],
  );

  useEffect(
    () =>
      on({
        'hrSheet.validated': (data: HrSheetBroadcastEvent) =>
          updateSheetValidation(data.employeeId, true, data.finishedAt),
        'hrSheet.invalidated': (data: HrSheetBroadcastEvent) =>
          updateSheetValidation(data.employeeId, false, data.finishedAt),
      }),
    [updateSheetValidation],
  );

  useEffect(() => {
    setSelectedIds([]);
  }, [datePickerValue]);

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
    document.addEventListener('click', close);
    document.addEventListener('scroll', close, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('scroll', close, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [contextMenu]);

  useEffect(() => {
    if (!nameMenu) return;
    const close = () => setNameMenu(null);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
    document.addEventListener('click', close);
    document.addEventListener('scroll', close, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('scroll', close, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [nameMenu]);

  const categoryOptions = useMemo(() => userCategories.map((element) => ({ value: element.id, label: element.name })), [
    userCategories,
  ]);

  const visibleCategoryIds = useMemo(
    () => categoryOptions.filter((option) => !hiddenCategories.includes(option.value)).map((option) => option.value),
    [categoryOptions, hiddenCategories],
  );

  const hiddenLabels = useMemo(
    () => categoryOptions.filter((option) => hiddenCategories.includes(option.value)).map((option) => option.label),
    [categoryOptions, hiddenCategories],
  );

  /** Perimetre retenu : ce que le manager considere comme a traiter ce mois. */
  const inScope = useMemo(
    () => dataSource.filter((sheet) => !sheet.status?.id || !hiddenCategories.includes(sheet.status.id)),
    [dataSource, hiddenCategories],
  );

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = inScope.filter((sheet) => {
      if (needle && !sheet.displayName?.toLowerCase().includes(needle)) return false;
      if (stateFilter === 'validated' && !sheet.validated) return false;
      if (stateFilter === 'pending' && sheet.validated) return false;
      return true;
    });

    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const left = sortValue(a, sort.key);
      const right = sortValue(b, sort.key);
      if (typeof left === 'number' && typeof right === 'number') return (left - right) * factor;
      return String(left).localeCompare(String(right)) * factor;
    });
  }, [inScope, search, stateFilter, sort]);

  const counts = useMemo(
    () => ({
      validated: inScope.filter((sheet) => sheet.validated).length,
      pending: inScope.filter((sheet) => !sheet.validated).length,
      withoutSsa: inScope.filter((sheet) => sheet.ssa === false).length,
      // Fiches ecartees par le masquage de categories : le dire evite de
      // croire que le mois ne contient que ce qu'on voit.
      hidden: dataSource.length - inScope.length,
    }),
    [dataSource, inScope],
  );

  const allSelected = rows.length > 0 && rows.every((sheet) => selectedIds.includes(sheet.recordId));

  const toggle = (recordId: string) =>
    setSelectedIds((previous) =>
      previous.includes(recordId) ? previous.filter((id) => id !== recordId) : [...previous, recordId],
    );

  const toggleAll = () => setSelectedIds(allSelected ? [] : rows.map((sheet) => sheet.recordId));

  const massPayload = () => ({
    departmentId: Number(activeDepartmentId),
    recordIds: selectedIds.map(Number),
    month: datePickerValue.format('YYYY-MM'),
  });

  /**
   * L'export se lance avec les memes questions que sur l'ecran d'export : quels
   * etablissements, et l'etat de la cloture. Ce bouton lancait la meme generation sans
   * rien demander, donc un groupe n'exportait qu'un etablissement sans le savoir.
   */
  const onWantToGenerate = () => setLaunchOpen(true);

  const onSort = (key: SortKey) =>
    updateSort(
      sort.key === key ? { key, direction: sort.direction === 'asc' ? 'desc' : 'asc' } : { key, direction: 'asc' },
    );

  const toggleCategory = (id: string) =>
    updateHiddenCategories(
      hiddenCategories.includes(id) ? hiddenCategories.filter((element) => element !== id) : [...hiddenCategories, id],
    );

  /** Meme endpoint que la validation en masse, sur une seule ligne. */
  const runOnSheet = (sheet: IHrSheet, action: 'validate' | 'invalidate') => {
    const payload = {
      departmentId: Number(activeDepartmentId),
      recordIds: [Number(sheet.recordId)],
      month: datePickerValue.format('YYYY-MM'),
    };
    if (action === 'validate') massValidateTimesheets(payload);
    else massInvalidateTimesheets(payload);
    setContextMenu(null);
  };

  const openDetail = (sheet: IHrSheet) =>
    history.push(periodSummaryDetailUrl(sheet.recordId, datePickerValue.clone().startOf('month').unix()));

  return (
    <>
      <ExportLaunchModal
        open={launchOpen}
        month={datePickerValue.format('YYYY-MM')}
        onClose={() => setLaunchOpen(false)}
        onLaunched={(period) =>
          // launched=1 : l'ecran d'export monte a froid et ne saurait pas, sinon,
          // qu'une generation vient de partir. Sans lui, ni bandeau ni suivi.
          history.push(`/app/payroll/export?month=${period}&launched=1`)
        }
      />

      <PageHead align="center">
        <Stack gap={6}>
          <PageTitle>{t('payroll.period-summary.title')}</PageTitle>
          <PageSubtitle>
            {t('payroll.period-summary.subtitle')}{' '}
            <strong>{t('payroll.period-summary.subtitle-strong')}</strong>
          </PageSubtitle>
        </Stack>
        <Inline style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Counters {...counts} hiddenLabels={hiddenLabels} />
          <MonthStepper
            label={datePickerValue.format('MMMM YYYY')}
            onPrevious={() => setDatePickerValue(datePickerValue.clone().subtract(1, 'month').startOf('month'))}
            onNext={() => setDatePickerValue(datePickerValue.clone().add(1, 'month').startOf('month'))}
          />
          {/* Sans fiche validee l'export n'a rien a envoyer : le bouton reste vert mais
              eteint, comme sur l'ecran d'export, plutot que de lancer un export vide. */}
          <Btn
            type="button"
            variant="primary"
            onClick={onWantToGenerate}
            disabled={counts.validated === 0}
            title={
              counts.validated === 0
                ? t('payroll.period-summary.no-validated-tooltip')
                : undefined
            }
          >
            <FontAwesomeIcon icon={faFileExcel} style={{ fontSize: 12 }} />
            {t('payroll.period-summary.generate-files')}
          </Btn>
        </Inline>
      </PageHead>

      <FilterBar>
        <SearchField
          className="search"
          value={search}
          onChange={setSearch}
          placeholder={t('payroll.period-summary.search-placeholder')}
        />
        <SelectField<StateFilter>
          value={stateFilter}
          onChange={setStateFilter}
          align="right"
          options={[
            { value: 'all', label: t('payroll.period-summary.state-all') },
            { value: 'validated', label: t('payroll.period-summary.state-validated') },
            { value: 'pending', label: t('payroll.period-summary.state-pending') },
          ]}
        />
        <MultiSelectField
          label={
            hiddenCategories.length === 0
              ? t('payroll.period-summary.all-categories')
              : t('payroll.period-summary.some-categories', {
                  visible: visibleCategoryIds.length,
                  total: categoryOptions.length,
                })
          }
          options={categoryOptions}
          selected={visibleCategoryIds}
          onToggle={toggleCategory}
          onSelectAll={() => updateHiddenCategories([])}
          onSelectNone={() => updateHiddenCategories(categoryOptions.map((option) => option.value))}
          align="right"
        />
      </FilterBar>

      {/* Ce qui est affiche doit etre dit : un collaborateur masque ne part pas
          en paie et l'oubli ne se voit pas autrement. */}
      {hiddenCategories.length > 0 && (
        <ScopeBar>
          <FontAwesomeIcon icon={faEyeSlash} />
          <span className="label">{t('payroll.period-summary.shown-label')}</span>
          <span className="chips">
            {visibleCategoryIds.length === 0 ? (
              <em>{t('payroll.period-summary.no-category')}</em>
            ) : (
              categoryOptions
                .filter((option) => visibleCategoryIds.includes(option.value))
                .map((option) => (
                  <Pill key={option.value} tone="success">
                    {option.label}
                    <button type="button" onClick={() => toggleCategory(option.value)} title={t('payroll.period-summary.hide-category')}>
                      <FontAwesomeIcon icon={faXmark} style={{ fontSize: 9 }} />
                    </button>
                  </Pill>
                ))
            )}
          </span>
          <span className="hidden-count" title={hiddenLabels.join(', ')}>
            {t(
              hiddenCategories.length > 1
                ? 'payroll.period-summary.hidden-summary-many'
                : 'payroll.period-summary.hidden-summary-one',
              { count: hiddenCategories.length, labels: hiddenLabels.join(', ') },
            )}
          </span>
          <LinkBtn type="button" onClick={() => updateHiddenCategories([])}>
            {t('payroll.period-summary.show-all')}
          </LinkBtn>
        </ScopeBar>
      )}

      {selectedIds.length > 0 && (
        <BulkBar>
          <div className="mark">
            <FontAwesomeIcon icon={faCheck} />
          </div>
          <span className="label">
            {t(
              selectedIds.length > 1
                ? 'payroll.period-summary.selected-many'
                : 'payroll.period-summary.selected-one',
              { count: selectedIds.length },
            )}
          </span>
          <button type="button" className="clear" onClick={() => setSelectedIds([])}>
            {t('payroll.period-summary.deselect-all')}
          </button>
          <Btn
            type="button"
            variant="dark-ghost"
            disabled={isInvalidating}
            onClick={() => massInvalidateTimesheets(massPayload())}
          >
            <FontAwesomeIcon icon={faXmark} style={{ fontSize: 10 }} />
            {t('payroll.period-summary.invalidate')}
          </Btn>
          <Btn
            type="button"
            variant="primary"
            disabled={isValidating}
            onClick={() => massValidateTimesheets(massPayload())}
          >
            <FontAwesomeIcon icon={faCheck} style={{ fontSize: 10 }} />
            {t('payroll.period-summary.validate-selected', { count: selectedIds.length })}
          </Btn>
        </BulkBar>
      )}

      <Card>
        <GridRow template={TEMPLATE} head>
          <Check
            checked={allSelected}
            onClick={toggleAll}
            label={t('payroll.period-summary.select-all')}
          />
          <SortHeader
            label={t('payroll.period-summary.col-collaborator')}
            sortKey="name"
            sort={sort}
            onSort={onSort}
          />
          <SortHeader label={t('payroll.period-summary.col-ssa')} sortKey="ssaId" sort={sort} onSort={onSort} />
          <SortHeader
            label={t('payroll.period-summary.col-planned')}
            sortKey="hours"
            sort={sort}
            onSort={onSort}
            align="right"
          />
          <SortHeader
            label={t('payroll.period-summary.col-clocked')}
            sortKey="clocking"
            sort={sort}
            onSort={onSort}
            align="right"
          />
          <SortHeader
            label={t('payroll.period-summary.col-absences')}
            sortKey="dayoffs"
            sort={sort}
            onSort={onSort}
            align="right"
          />
          <SortHeader
            label={t('payroll.period-summary.col-state')}
            sortKey="state"
            sort={sort}
            onSort={onSort}
            align="right"
          />
          <div />
        </GridRow>

        {loading ? (
          <Empty>
            <Spin spinning />
          </Empty>
        ) : rows.length === 0 ? (
          <Empty>{t('payroll.period-summary.empty')}</Empty>
        ) : (
          rows.map((sheet) => {
            const isSelected = selectedIds.includes(sheet.recordId);
            return (
              <Row
                key={sheet.recordId}
                template={TEMPLATE}
                tone={isSelected ? 'success' : sheet.validated ? 'validated' : undefined}
                onClick={() => openDetail(sheet)}
                onContextMenu={(event) => {
                  event.preventDefault();
                  setContextMenu({ x: event.clientX, y: event.clientY, sheet });
                }}
              >
                <div onClick={(event) => event.stopPropagation()}>
                  <Check
                    checked={isSelected}
                    onClick={() => toggle(sheet.recordId)}
                    label={t('payroll.period-summary.select-sheet-of', { name: sheet.displayName })}
                  />
                </div>
                <Person>
                  <Avatar color={avatarColor(sheet.recordId)} src={photos[sheet.recordId]}>
                    {initials(sheet)}
                  </Avatar>
                  <Stack gap={1}>
                    {/* Le nom demande ou aller, la ligne mene toujours a la fiche. */}
                    <button
                      type="button"
                      className="name"
                      onClick={(event) => {
                        event.stopPropagation();
                        const box = event.currentTarget.getBoundingClientRect();
                        setContextMenu(null);
                        setNameMenu({ x: box.left, y: box.bottom + 6, sheet });
                      }}
                      title={t('payroll.period-summary.name-menu-title', { name: sheet.displayName })}
                    >
                      {sheet.displayName}
                    </button>
                    <span className="role">{sheet.status?.name}</span>
                  </Stack>
                </Person>
                <div>
                  <Inline gap={7}>
                    {sheet.ssa === true && (
                      <FontAwesomeIcon icon={faCheck} style={{ fontSize: 10, color: 'var(--shy-green-dark)' }} />
                    )}
                    {sheet.ssa === false && (
                      <FontAwesomeIcon
                        icon={faTriangleExclamation}
                        style={{ fontSize: 10, color: 'var(--status-red)' }}
                        title={t('payroll.period-summary.no-ssa-link')}
                      />
                    )}
                    <span>{sheet.ssaId || <span className="dim">{EMPTY}</span>}</span>
                  </Inline>
                </div>
                <div className="right">{formatHours(Number(sheet.hours) || 0)}</div>
                <div className="right">{formatHours(Number(sheet.clocking) || 0)}</div>
                <div className="right">{formatHours(Number(sheet.dayoffs) || 0)}</div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    gap: 6,
                    flexWrap: 'wrap',
                  }}
                >
                  {/* Non validee = non transmise : meme rouge que le compteur. */}
                  {sheet.validated ? (
                    <Pill tone="success">{t('payroll.period-summary.pill-validated')}</Pill>
                  ) : (
                    <Pill tone="danger">{t('payroll.period-summary.pill-not-validated')}</Pill>
                  )}
                  <Pill
                    tone="outline"
                    title={CALC_BASE[sheet.viewmode] ? t(CALC_BASE[sheet.viewmode].hint) : undefined}
                  >
                    {CALC_BASE[sheet.viewmode] ? t(CALC_BASE[sheet.viewmode].label) : ''}
                  </Pill>
                  {/* Quand et par qui : une validation sans auteur ne se discute pas. */}
                  {sheet.validated && sheet.validatedAt && (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 300,
                        lineHeight: 1.3,
                        color: 'var(--fg-2)',
                        width: '100%',
                        // Cadre sur le bord droit des pastilles, pas sur la colonne.
                        textAlign: 'right',
                        marginTop: -2,
                      }}
                    >
                      {formatStamp(sheet.validatedAt, activeDepartment?.timezone)}
                      {sheet.validatedBy ? ` · ${sheet.validatedBy}` : ''}
                    </span>
                  )}
                </div>
                <RowActions onClick={(event) => event.stopPropagation()}>
                  <button
                    type="button"
                    title={t('payroll.period-summary.open-sheet')}
                    onClick={() => openDetail(sheet)}
                  >
                    <FontAwesomeIcon icon={faEye} />
                  </button>
                </RowActions>
              </Row>
            );
          })
        )}
      </Card>

      {nameMenu && (
        <ContextMenu style={{ top: nameMenu.y, left: nameMenu.x }} onClick={(event) => event.stopPropagation()}>
          <div className="who">{nameMenu.sheet.displayName}</div>
          <button type="button" onClick={() => history.push(`/app/team/collaborators/${nameMenu.sheet.recordId}`)}>
            <FontAwesomeIcon icon={faUser} />
            {t('payroll.period-summary.see-profile')}
          </button>
          <button type="button" onClick={() => openDetail(nameMenu.sheet)}>
            <FontAwesomeIcon icon={faFileLines} />
            {t('payroll.period-summary.see-sheet')}
          </button>
        </ContextMenu>
      )}

      {contextMenu && (
        <ContextMenu style={{ top: contextMenu.y, left: contextMenu.x }} onClick={(event) => event.stopPropagation()}>
          <div className="who">{contextMenu.sheet.displayName}</div>
          <button
            type="button"
            disabled={contextMenu.sheet.validated || isValidating}
            onClick={() => runOnSheet(contextMenu.sheet, 'validate')}
          >
            <FontAwesomeIcon icon={faCheck} />
            {t('payroll.period-summary.validate-sheet')}
          </button>
          <button
            type="button"
            disabled={!contextMenu.sheet.validated || isInvalidating}
            onClick={() => runOnSheet(contextMenu.sheet, 'invalidate')}
          >
            <FontAwesomeIcon icon={faXmark} />
            {t('payroll.period-summary.unvalidate-sheet')}
          </button>
        </ContextMenu>
      )}

      <Footer>
        <div className="legend">
          <Counters {...counts} hiddenLabels={hiddenLabels} />
        </div>
        {counts.withoutSsa > 0 && (
          <div className="warning">
            <FontAwesomeIcon icon={faTriangleExclamation} style={{ color: 'var(--status-red)' }} />
            {t('payroll.period-summary.without-ssa-warning')}
          </div>
        )}
      </Footer>
    </>
  );
};

export default PeriodSummaryList;
