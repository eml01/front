import { useAppState } from '@/hooks/use-app-state';
import { IHrSheet as IHrSheetRow } from '@/pages/app/reports/hr-sheets';
import { downloadTimesheetExcel } from '@/pages/app/reports/hr-sheets/api/timesheets';
import { useInvalidateTimesheet } from '@/pages/app/reports/hr-sheets/hooks/useInvalidateTimesheet';
import { useTimesheetDetail } from '@/pages/app/reports/hr-sheets/hooks/useTimesheetDetail';
import { useValidateTimesheet } from '@/pages/app/reports/hr-sheets/hooks/useValidateTimesheet';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IHrSheetTimesheets } from '@/types/reports/timesheets/sheet.model';
import { getDatesBetweenDates, handleError, hasFeature } from '@/utils';
import { faClock, faFileExcel, faFileLines } from '@fortawesome/free-regular-svg-icons';
import {
  faArrowLeft,
  faArrowRight,
  faCheck,
  faChevronLeft,
  faChevronRight,
  faCircle,
  faCircleExclamation,
  faCircleInfo,
  faClockRotateLeft,
  faEllipsis,
  faPrint,
  faRotateLeft,
  faRotateRight,
  faTriangleExclamation,
  faUsers,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Spin, message } from 'antd';
import axios from 'axios';
import { saveAs } from 'file-saver';
import moment, { Moment } from 'moment';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { Avatar, Btn, Pill, Segmented } from '../../components/ui';
import { formatStamp } from '../../format';
import AddCodeModal from './AddCodeModal';
import HistoryModal from './HistoryModal';
import RulesReport from './RulesReport';
import SheetGrid from './SheetGrid';
import { SheetFormat, buildSheetModel, formatSheetHours } from './model';

const FORMAT_KEY = 'payroll:sheet:format';
const FULLMONTH_KEY = 'payroll:sheet:fullmonth';

/* ------------------------------------------------------------------ layout */

const Screen = styled.div`
  display: flex;
  flex-direction: column;
`;

const TopBar = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 18px 32px;
  background: #fff;
  border-bottom: 1px solid var(--border-1);
  flex-wrap: wrap;

  .back {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 13px;
    font-weight: 600;
    color: var(--fg-2);
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    white-space: nowrap;

    &:hover {
      color: var(--fg-1);
    }
  }

  .divider {
    width: 1px;
    height: 28px;
    background: var(--border-1);
    flex: none;
  }

  .identity {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    min-width: 0;
  }

  .name {
    font-size: 17px;
    font-weight: 600;
    white-space: nowrap;
  }

  .meta {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const Siblings = styled.div`
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid var(--border-2);
  background: #fff;
  flex: none;

  button {
    display: flex;
    align-items: center;
    gap: 7px;
    height: 32px;
    padding: 0 12px;
    border: none;
    border-radius: 999px;
    background: none;
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    color: var(--fg-2);
    white-space: nowrap;
    cursor: pointer;

    &:hover:not(:disabled) {
      background: var(--shy-grey-50);
      color: var(--fg-1);
    }

    &:disabled {
      color: var(--fg-3);
      cursor: default;
    }
  }

  .position {
    padding: 0 10px;
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-3);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
`;

const MonthStep = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  height: 38px;
  padding: 0 14px;
  border: 1px solid var(--border-2);
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  flex: none;
  white-space: nowrap;
  text-transform: capitalize;

  button {
    background: none;
    border: none;
    padding: 0;
    color: var(--shy-grey-300);
    cursor: pointer;

    &:hover {
      color: var(--fg-1);
    }
  }
`;

const MenuWrapper = styled.div`
  position: relative;
  flex: none;

  .trigger {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    border: 1px solid var(--border-2);
    border-radius: 12px;
    background: #fff;
    color: var(--fg-2);
    cursor: pointer;

    &:hover {
      border-color: var(--accent);
    }
  }

  .menu {
    position: absolute;
    top: 44px;
    right: 0;
    z-index: 20;
    width: 288px;
    padding: 6px;
    border-radius: 12px;
    background: #fff;
    border: 1px solid var(--border-1);
    box-shadow: 0 12px 32px rgba(31, 44, 61, 0.12);
  }

  .menu-title {
    padding: 9px 11px 5px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--shy-grey-400);
  }

  .menu-toggles {
    padding: 0 11px 8px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .menu-separator {
    height: 1px;
    background: var(--border-1);
    margin: 5px 0;
  }

  .menu-item {
    display: flex;
    align-items: center;
    gap: 11px;
    width: 100%;
    padding: 9px 11px;
    border: none;
    border-radius: 9px;
    background: none;
    font-family: inherit;
    font-size: 13px;
    font-weight: 300;
    color: var(--fg-1);
    text-align: left;
    white-space: nowrap;
    cursor: pointer;

    svg {
      width: 14px;
      color: var(--fg-2);
    }

    &:hover {
      background: var(--shy-grey-50);
    }

    &:disabled {
      color: var(--fg-3);
      cursor: default;

      svg {
        color: var(--fg-3);
      }

      &:hover {
        background: none;
      }
    }

    &.danger {
      color: var(--status-red);

      svg {
        color: var(--status-red);
      }
    }
  }
`;

const Content = styled.div`
  padding: 22px 32px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Metrics = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 1px;
  background: var(--border-1);
  border: 1px solid var(--border-1);
  border-radius: 16px;
  overflow: hidden;

  @media screen and (max-width: 1200px) {
    grid-template-columns: repeat(2, 1fr);
  }

  .metric {
    background: #fff;
    padding: 15px 18px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  /* La base de calcul de la fiche se voit d'un coup d'oeil. */
  .metric.is-base {
    background: var(--shy-green-light);
  }

  .label {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
    white-space: nowrap;
  }

  .value {
    font-size: 19px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .hint {
    font-size: 10px;
    font-weight: 300;
    color: var(--fg-3);
    white-space: nowrap;
  }
`;

const Banner = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 18px;
  border-radius: 12px;
  background: #fffcf5;
  border: 1px solid #f5e3be;
  font-size: 12px;
  font-weight: 300;
  color: var(--fg-1);

  span.text {
    flex: 1;
  }
`;

const ActionBar = styled.div`
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 16px 32px;
  background: #fff;
  border-top: 1px solid var(--border-1);
  box-shadow: 0 -6px 18px rgba(31, 44, 61, 0.06);
  position: sticky;
  bottom: 0;
  z-index: 5;
  flex-wrap: wrap;

  .state {
    display: flex;
    align-items: center;
    gap: 11px;
    flex: 1;
    min-width: 0;
  }

  .title {
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
  }

  .detail {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: none;
  }
`;

const Loader = styled.div`
  display: flex;
  justify-content: center;
  padding: 80px;
`;

/* ------------------------------------------------------------------ saisie */

/** Reprend la tolerance de saisie de l'ecran actuel : "7", "7.5", "7,5", "7:30". */
const parseInput = (raw: string): number | null => {
  const input = raw.trim();
  if (/[^0-9.,:]/.test(input)) return null;

  if (input.includes(':')) {
    const [hours, minutes = '0'] = input.split(':');
    if (minutes.length < 2) return null;
    const capped = Math.min(59, Number(minutes));
    return Number((Number(hours) + capped / 60).toFixed(2));
  }
  const value = Number(input.replace(',', '.'));
  if (Number.isNaN(value)) return null;
  return Number(Math.min(value, 23.99 * 31).toFixed(2));
};

/** Seules les valeurs qui ont bouge sont envoyees. */
const findDifferences = (before: IHrSheetTimesheets, after: IHrSheetTimesheets) => {
  const differences: IHrSheetTimesheets = {};
  Object.keys(after).forEach((code) => {
    differences[code] = {};
    Object.keys(after[code]).forEach((date) => {
      const previous = before[code]?.[date];
      if (!previous || previous.value !== after[code][date].value) {
        differences[code][date] = { value: after[code][date].value };
      }
    });
  });
  return differences;
};

/* ------------------------------------------------------------------ screen */

interface Props {
  userRecordId: string;
  start: string;
  month: Moment;
  hrSheets: IHrSheetRow[];
  listUrl: string;
  detailUrlFor: (recordId: string) => string;
  onMonthChange: (month: Moment) => void;
}

const SheetScreen: React.FC<Props> = ({
  userRecordId,
  start,
  month,
  hrSheets,
  listUrl,
  detailUrlFor,
  onMonthChange,
}) => {
  const { t } = useTranslation();
  const history = useHistory();
  const { search } = useLocation();
  const { activeDepartmentId, activeDepartment, users, features } = useAppState();

  const [format, setFormat] = useState<SheetFormat>(() => (localStorage.getItem(FORMAT_KEY) as SheetFormat) || 'clock');
  const [fullmonth, setFullmonth] = useState<boolean>(() => localStorage.getItem(FULLMONTH_KEY) === 'true');
  const [viewMode, setViewMode] = useState<'planned' | 'clocking' | undefined>(undefined);
  const [result, setResult] = useState<IHrSheetTimesheets>({});
  const [pristine, setPristine] = useState<IHrSheetTimesheets>({});
  const [invalidCells, setInvalidCells] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  /** Change a chaque chargement de fiche : force les cellules a se re-afficher. */
  const [revision, setRevision] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addCodeOpen, setAddCodeOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  /** 'sheet' | 'month' pendant la generation du fichier cote serveur. */
  const [exporting, setExporting] = useState<'sheet' | 'month' | null>(null);
  const menu = useRef<HTMLDivElement>(null);

  const monthKey = month.format('YYYY-MM');
  const periodType = fullmonth ? 'month-full-weeks' : 'month';
  const engine = new URLSearchParams(search).get('engine') ?? undefined;
  const clockingEnabled = hasFeature(features, FeatureSlug.CLOCKING);

  const { sheet, loading, refetch } = useTimesheetDetail({
    profileRecordId: userRecordId,
    month: monthKey,
    periodType,
    viewMode,
    engine,
  });

  const { validateTimesheet, isLoading: validating } = useValidateTimesheet(() => {
    message.success(t('payroll.sheet.sheet-validated'));
    refetch();
  });
  const { invalidateTimesheet, isLoading: invalidating } = useInvalidateTimesheet(() => {
    message.success(t('payroll.sheet.sheet-unvalidated'));
    refetch();
  });

  useEffect(() => {
    if (!sheet) return;
    setResult({ ...sheet.TIMESHEETS });
    setPristine(JSON.parse(JSON.stringify(sheet.TIMESHEETS)));
    setInvalidCells([]);
    setRevision((current) => current + 1);
  }, [sheet]);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (event: MouseEvent) => {
      if (menu.current && !menu.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [menuOpen]);

  const row = hrSheets.find((element) => element.recordId == userRecordId);
  const user = users.find((element) => element.recordId == userRecordId);
  const position = hrSheets.findIndex((element) => element.recordId == userRecordId);
  const previous = position > 0 ? hrSheets[position - 1] : null;
  const next = position !== -1 && position < hrSheets.length - 1 ? hrSheets[position + 1] : null;

  /** Contrat mensuel estime comme sur l'ecran actuel : heures/jour x jours ouvrables. */
  const contractHours = useMemo(() => {
    if (!user?.hrHoursWeek || !user?.hrDaysWeek) return null;
    const workdays = getDatesBetweenDates(month.clone().startOf('month'), month.clone().endOf('month')).filter(
      (date) => moment(date).isoWeekday() <= 5,
    ).length;
    return (user.hrHoursWeek / user.hrDaysWeek) * workdays;
  }, [user, month]);

  const model = useMemo(
    () => (sheet ? buildSheetModel({ sheet, monthKey, result, clockingEnabled, contractHours, t }) : null),
    [sheet, monthKey, result, clockingEnabled, contractHours],
  );

  const dirty = useMemo(() => JSON.stringify(pristine) !== JSON.stringify(result), [pristine, result]);
  const validatedAt = typeof sheet?.PARAMS.validated === 'string' ? sheet.PARAMS.validated : null;
  /** Connu seulement pour les validations faites depuis juillet 2026. */
  const validatedBy = sheet?.PARAMS.validatedBy ?? null;
  /**
   * Valide, mais la periode a bouge depuis : l'export enverra la version gelee, donc
   * la pastille verte seule mentirait par omission.
   */
  const drift = validatedAt ? sheet?.PARAMS.changedSinceValidation ?? null : null;
  /**
   * Les pointages reellement ouverts, que la fiche porte deja. L'avertissement se
   * declenchait sur le seul fait d'etre dans le mois courant, donc il s'affichait
   * aussi quand il n'y en avait aucun : un avertissement toujours la n'avertit plus.
   */
  const unclosedClockings = useMemo(() => sheet?.WARNINGS?.UNCLOSED_CLOCKINGS ?? [], [sheet]);

  /**
   * Les journees de la semaine a cheval que la vue mois n'affiche pas : elles
   * existent, mais sur la fiche du mois voisin. Sans le dire, des heures reelles
   * passent pour manquantes.
   */
  const outsideMonth = useMemo(
    () => [...(sheet?.WARNINGS?.OUTSIDE_MONTH?.before ?? []), ...(sheet?.WARNINGS?.OUTSIDE_MONTH?.after ?? [])],
    [sheet],
  );

  /**
   * Vider une cellule remet la valeur d'origine : c'est une annulation, pas une
   * mise a zero. Pour transmettre zero, il faut ecrire 0 explicitement.
   */
  const onCellRevert = (code: string, date: string) => {
    setInvalidCells((previousKeys) => previousKeys.filter((element) => element !== `${code}-${date}`));
    setResult((current) => {
      const original = pristine[code]?.[date];
      const dates = { ...current[code] };
      if (original) {
        dates[date] = { value: original.value };
      } else {
        delete dates[date];
      }
      return { ...current, [code]: dates };
    });
  };

  const onCellChange = (code: string, date: string, raw: string) => {
    const key = `${code}-${date}`;
    if (raw.trim() === '') {
      onCellRevert(code, date);
      return;
    }
    const value = parseInput(raw);
    if (value === null) {
      setInvalidCells((previousKeys) => (previousKeys.includes(key) ? previousKeys : [...previousKeys, key]));
      return;
    }
    setInvalidCells((previousKeys) => previousKeys.filter((element) => element !== key));
    setResult((current) => ({ ...current, [code]: { ...current[code], [date]: { value } } }));
  };

  const onSave = () => {
    if (invalidCells.length) {
      message.error(t('payroll.sheet.invalid-cells'));
      return;
    }
    setSaving(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/reports/hr-sheets/new/${userRecordId}`,
        { TIMESHEETS: findDifferences(pristine, result) },
        {
          params: {
            departmentId: activeDepartmentId,
            start: month.clone().startOf('month').unix(),
            fullmonth,
            type: sheet?.PARAMS.type,
          },
        },
      )
      .then(() => {
        message.success(t('payroll.sheet.saved'));
        refetch();
      })
      .catch((error) => handleError(error))
      .finally(() => setSaving(false));
  };

  /**
   * Le fichier est construit cote serveur, avec la meme mise en page que la
   * grille. `scope` 'month' exporte tout le departement, une feuille par
   * collaborateur.
   */
  const onExportExcel = (scope: 'sheet' | 'month') => {
    setMenuOpen(false);
    setExporting(scope);
    downloadTimesheetExcel({
      month: monthKey,
      periodType,
      recordId: scope === 'sheet' ? userRecordId : undefined,
    })
      .then(({ blob, filename }) => saveAs(blob, filename))
      .catch(async (error) => {
        // La requete attend un fichier : le corps d'erreur est donc un blob,
        // qu'il faut relire pour afficher le message du serveur (periode vide,
        // trop de fiches). Le serveur repond en JSON de validation.
        const body = error?.response;
        const text = body instanceof Blob ? await body.text() : '';
        let reason = text;
        try {
          reason = JSON.parse(text)?.message ?? text;
        } catch {
          // Reponse non JSON : on garde le texte brut.
        }
        message.error(reason || t('payroll.sheet.error-export'));
      })
      .finally(() => setExporting(null));
  };

  const mutationPayload = {
    recordId: userRecordId,
    departmentId: Number(activeDepartmentId),
    month: monthKey,
    periodType: periodType as 'month' | 'month-full-weeks',
  };

  const onValidate = (thenNext = false) => {
    validateTimesheet(mutationPayload);
    if (thenNext && next) {
      history.push(detailUrlFor(next.recordId));
    }
  };

  const updateFormat = (next: SheetFormat) => {
    setFormat(next);
    localStorage.setItem(FORMAT_KEY, next);
  };

  const updateFullmonth = (next: boolean) => {
    setFullmonth(next);
    localStorage.setItem(FULLMONTH_KEY, String(next));
  };

  if (!sheet || !model) {
    return (
      <Loader>
        <Spin spinning={loading} />
      </Loader>
    );
  }

  const { totals } = model;
  const gap = totals.clocked - totals.planned;
  const roleLabel = row?.status?.name ?? user?.userType?.name ?? '';
  const contractLabel = user?.hrHoursWeek
    ? `${t('payroll.sheet.contract-week', { hours: user.hrHoursWeek })}${
        totals.contract
          ? t('payroll.sheet.contract-month-suffix', { hours: formatSheetHours(totals.contract, format) })
          : ''
      }`
    : null;

  return (
    <Screen>
      <TopBar>
        <button type="button" className="back" onClick={() => history.push(listUrl)}>
          <FontAwesomeIcon icon={faArrowLeft} />
          {t('payroll.sheet.title')}
        </button>
        <span className="divider" />

        <div className="identity">
          <Avatar color="var(--status-purple)" size={38} src={user?.picture}>
            {`${sheet.user.name.charAt(0)}${sheet.user.name.split(' ')[1]?.charAt(0) ?? ''}`.toUpperCase()}
          </Avatar>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="name">{sheet.user.name}</span>
              {validatedAt && drift ? (
                <Pill tone="danger">
                  <FontAwesomeIcon icon={faCircle} style={{ fontSize: 6 }} />
                  {t('payroll.sheet.to-revalidate')}
                </Pill>
              ) : validatedAt ? (
                <Pill tone="success">
                  <FontAwesomeIcon icon={faCircle} style={{ fontSize: 6 }} />
                  {t('payroll.sheet.validated')}
                </Pill>
              ) : (
                <Pill tone="warning">
                  <FontAwesomeIcon icon={faCircle} style={{ fontSize: 6 }} />
                  {t('payroll.sheet.not-validated')}
                </Pill>
              )}
            </div>
            <span className="meta">
              {[
                roleLabel,
                contractLabel,
                row?.ssaId ? t('payroll.sheet.ssa', { id: row.ssaId }) : null,
                t('payroll.sheet.worked-days', { count: totals.workedDays }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
        </div>

        <Siblings>
          <button
            type="button"
            disabled={!previous}
            onClick={() => previous && history.push(detailUrlFor(previous.recordId))}
            title={previous?.displayName}
          >
            <FontAwesomeIcon icon={faChevronLeft} style={{ fontSize: 10 }} />
            {t('payroll.sheet.previous')}
          </button>
          <span className="position">{position === -1 ? '—' : `${position + 1} / ${hrSheets.length}`}</span>
          <button
            type="button"
            disabled={!next}
            onClick={() => next && history.push(detailUrlFor(next.recordId))}
            title={next?.displayName}
          >
            {t('payroll.sheet.next')}
            <FontAwesomeIcon icon={faChevronRight} style={{ fontSize: 10 }} />
          </button>
        </Siblings>

        <span className="divider" />

        <MonthStep>
          <button
            type="button"
            aria-label={t('payroll.previous-month')}
            onClick={() => onMonthChange(month.clone().subtract(1, 'month').startOf('month'))}
          >
            <FontAwesomeIcon icon={faChevronLeft} style={{ fontSize: 10 }} />
          </button>
          {month.format('MMMM YYYY')}
          <button
            type="button"
            aria-label={t('payroll.next-month')}
            onClick={() => onMonthChange(month.clone().add(1, 'month').startOf('month'))}
          >
            <FontAwesomeIcon icon={faChevronRight} style={{ fontSize: 10 }} />
          </button>
        </MonthStep>

        <MenuWrapper ref={menu}>
          <button
            type="button"
            className="trigger"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={t('payroll.sheet.display')}
          >
            <FontAwesomeIcon icon={faEllipsis} />
          </button>
          {menuOpen && (
            <div className="menu">
              <div className="menu-title">{t('payroll.sheet.display')}</div>
              <div className="menu-toggles">
                <Segmented
                  value={fullmonth ? 'weeks' : 'month'}
                  onChange={(value) => updateFullmonth(value === 'weeks')}
                  options={[
                    { value: 'month', label: t('payroll.sheet.whole-month') },
                    { value: 'weeks', label: t('payroll.sheet.whole-weeks') },
                  ]}
                />
                <Segmented<SheetFormat>
                  value={format}
                  onChange={updateFormat}
                  options={[
                    { value: 'clock', label: 'hh:mm' },
                    { value: 'decimal', label: t('payroll.sheet.decimals') },
                  ]}
                />
                {clockingEnabled && (
                  <Segmented
                    value={sheet.PARAMS.type === 'CLOCKING' ? 'clocking' : 'planned'}
                    onChange={(value) => setViewMode(value as 'planned' | 'clocking')}
                    options={[
                      { value: 'planned', label: t('payroll.sheet.planned') },
                      { value: 'clocking', label: t('payroll.sheet.clocked') },
                    ]}
                  />
                )}
              </div>

              <div className="menu-separator" />
              <button
                type="button"
                className="menu-item"
                disabled={exporting !== null}
                onClick={() => onExportExcel('sheet')}
              >
                <FontAwesomeIcon icon={faFileExcel} />
                {exporting === 'sheet' ? t('payroll.sheet.exporting') : t('payroll.sheet.export-sheet')}
              </button>
              <button
                type="button"
                className="menu-item"
                disabled={exporting !== null}
                onClick={() => onExportExcel('month')}
              >
                <FontAwesomeIcon icon={faUsers} />
                {exporting === 'month' ? t('payroll.sheet.exporting') : t('payroll.sheet.export-month')}
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setHistoryOpen(true);
                  setMenuOpen(false);
                }}
              >
                <FontAwesomeIcon icon={faClockRotateLeft} />
                {t('payroll.sheet.history')}
              </button>

              <div className="menu-separator" />
              <button
                type="button"
                className="menu-item"
                onClick={() => history.push(`/app/clockings/${month.clone().startOf('month').format('YYYY-MM-DD')}`)}
              >
                <FontAwesomeIcon icon={faClock} />
                {t('payroll.sheet.see-clockings')}
              </button>
              <button type="button" className="menu-item" onClick={() => history.push('/app/payroll/full-report')}>
                <FontAwesomeIcon icon={faFileLines} />
                {t('payroll.sheet.open-full-report')}
              </button>
              <button type="button" className="menu-item" onClick={() => window.print()}>
                <FontAwesomeIcon icon={faPrint} />
                {t('payroll.sheet.print')}
              </button>

              <div className="menu-separator" />
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setResult(JSON.parse(JSON.stringify(pristine)));
                  setInvalidCells([]);
                  setMenuOpen(false);
                }}
              >
                <FontAwesomeIcon icon={faRotateLeft} />
                {t('payroll.sheet.reset-sent')}
              </button>
              {validatedAt && (
                <button
                  type="button"
                  className="menu-item danger"
                  onClick={() => {
                    invalidateTimesheet(mutationPayload);
                    setMenuOpen(false);
                  }}
                >
                  <FontAwesomeIcon icon={faXmark} />
                  {t('payroll.sheet.unvalidate')}
                </button>
              )}
            </div>
          )}
        </MenuWrapper>
      </TopBar>

      <Content>
        <Metrics>
          <div className={`metric${model.base === 'planned' ? ' is-base' : ''}`}>
            <span className="label">
              {t('payroll.sheet.planned')}
              {model.base === 'planned' ? t('payroll.sheet.base-suffix') : ''}
            </span>
            <span className="value">{formatSheetHours(totals.planned, format)}</span>
            <span className="hint">
              {totals.contract
                ? t('payroll.sheet.contract', { hours: formatSheetHours(totals.contract, format) })
                : t('payroll.sheet.no-contract')}
            </span>
          </div>
          <div className={`metric${model.base === 'clocked' ? ' is-base' : ''}`}>
            <span className="label">
              {t('payroll.sheet.clocked')}
              {model.base === 'clocked' ? t('payroll.sheet.base-suffix') : ''}
            </span>
            <span className="value">{formatSheetHours(totals.clocked, format)}</span>
            <span className="hint">{t('payroll.sheet.worked-days', { count: totals.workedDays })}</span>
          </div>
          <div className="metric">
            <span className="label">{t('payroll.sheet.sent')}</span>
            <span className="value" style={{ color: 'var(--shy-green-dark)' }}>
              {formatSheetHours(totals.sent, format)}
            </span>
            <span className="hint">
              {t(totals.sentCodes.length > 1 ? 'payroll.sheet.codes-many' : 'payroll.sheet.codes-one', {
                count: totals.sentCodes.length,
              })}
              {totals.sentCodes.length ? ` · ${totals.sentCodes.join(' · ')}` : ''}
            </span>
          </div>
          <div className="metric">
            <span className="label">{t('payroll.sheet.gap')}</span>
            <span className="value" style={{ color: gap < 0 ? 'var(--status-red)' : 'var(--fg-1)' }}>
              {gap > 0 ? '+' : ''}
              {formatSheetHours(gap, format)}
            </span>
            <span className="hint">
              {totals.notClocked > 0
                ? t('payroll.sheet.not-clocked', { hours: formatSheetHours(totals.notClocked, format) })
                : '—'}
            </span>
          </div>
          <div className="metric">
            <span className="label">{t('payroll.sheet.to-handle')}</span>
            <span
              className="value"
              style={{ color: totals.anomalies.length ? 'var(--status-red)' : 'var(--shy-green-dark)' }}
            >
              {totals.anomalies.length
                ? t(totals.anomalies.length > 1 ? 'payroll.sheet.anomalies-many' : 'payroll.sheet.anomalies-one', {
                    count: totals.anomalies.length,
                  })
                : t('payroll.sheet.no-anomaly')}
            </span>
            <span className="hint">
              {totals.anomalies.length
                ? totals.anomalies
                    .slice(0, 2)
                    .map((day) => `${day.weekdayLabel} ${day.dayLabel}`)
                    .join(', ')
                : t('payroll.sheet.nothing-to-fix')}
            </span>
          </div>
        </Metrics>

        {clockingEnabled && sheet.PARAMS.type === 'CLOCKING' && unclosedClockings.length > 0 && (
          <Banner>
            <FontAwesomeIcon icon={faCircleExclamation} style={{ fontSize: 13, color: 'var(--status-orange)' }} />
            <span className="text">
              {t(unclosedClockings.length > 1 ? 'payroll.sheet.unclosed-many' : 'payroll.sheet.unclosed-one', {
                count: unclosedClockings.length,
              })}
              {unclosedClockings
                .slice(0, 4)
                .map((entry) =>
                  [entry.startDate ? moment(entry.startDate).format('DD/MM') : null, entry.startTime]
                    .filter(Boolean)
                    .join(' à '),
                )
                .join(', ')}
              {unclosedClockings.length > 4 ? '…' : ''}
              {t('payroll.sheet.unclosed-tail')}
            </span>
          </Banner>
        )}

        {outsideMonth.length > 0 && (
          <Banner>
            <FontAwesomeIcon icon={faCircleInfo} style={{ fontSize: 13, color: 'var(--status-blue)' }} />
            <span className="text">
              {t(outsideMonth.length > 1 ? 'payroll.sheet.outside-many' : 'payroll.sheet.outside-one', {
                count: outsideMonth.length,
              })}
              {outsideMonth
                .slice(0, 6)
                .map((date) => moment(date).format('DD/MM'))
                .join(', ')}
              {outsideMonth.length > 6 ? '…' : ''}
              {t('payroll.sheet.outside-tail', {
                sheet: moment(outsideMonth[0]).isBefore(month, 'month')
                  ? t('payroll.sheet.outside-previous')
                  : t('payroll.sheet.outside-next'),
              })}
              <button
                type="button"
                onClick={() => updateFullmonth(true)}
                style={{
                  marginLeft: 6,
                  padding: 0,
                  border: 'none',
                  background: 'none',
                  font: 'inherit',
                  color: 'var(--shy-green-dark)',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                }}
              >
                {t('payroll.sheet.show-full-weeks')}
              </button>
            </span>
          </Banner>
        )}

        <SheetGrid
          model={model}
          format={format}
          revision={revision}
          invalidCells={invalidCells}
          onCellChange={onCellChange}
          onAddCode={() => setAddCodeOpen(true)}
        />

        <RulesReport
          rules={(sheet as any).RULES_REPORT}
          base={sheet.PARAMS?.type === 'CLOCKING' ? 'clocking' : 'planned'}
        />

        <AddCodeModal
          open={addCodeOpen}
          sheet={sheet}
          usedCodes={Object.keys(result)}
          monthLabel={model.monthLabel}
          onClose={() => setAddCodeOpen(false)}
          /** La ligne arrive vide : le manager saisit ensuite jour par jour. */
          onAdd={(code) => {
            setResult((current) => ({ ...current, [code]: {} }));
            message.success(t('payroll.sheet.code-added', { code }));
          }}
        />

        <HistoryModal
          open={historyOpen}
          sheet={sheet}
          userRecordId={userRecordId}
          month={monthKey}
          periodType={periodType}
          format={format}
          monthLabel={model.monthLabel}
          onClose={() => setHistoryOpen(false)}
        />
      </Content>

      <ActionBar>
        <div className="state">
          <FontAwesomeIcon
            icon={validatedAt ? faCheck : faTriangleExclamation}
            style={{ fontSize: 13, color: validatedAt ? 'var(--shy-green-dark)' : 'var(--status-orange)' }}
          />
          <span className="title">{validatedAt ? t('payroll.sheet.validated') : t('payroll.sheet.not-validated')}</span>
          <span className="detail">
            {dirty
              ? t('payroll.sheet.unsaved')
              : validatedAt && drift
              ? t(drift.days > 1 ? 'payroll.sheet.drift-many' : 'payroll.sheet.drift-one', {
                  count: drift.days,
                  stamp: formatStamp(validatedAt, activeDepartment?.timezone),
                  dates: `${drift.dates.map((date) => moment(date).format('DD/MM')).join(', ')}${
                    drift.days > drift.dates.length ? '…' : ''
                  }`,
                })
              : validatedAt
              ? t(
                  totals.sentCodes.length > 1
                    ? 'payroll.sheet.validated-summary-many'
                    : 'payroll.sheet.validated-summary-one',
                  {
                    stamp: formatStamp(validatedAt, activeDepartment?.timezone),
                    by: validatedBy ? t('payroll.sheet.validated-by-suffix', { name: validatedBy }) : '',
                    hours: formatSheetHours(totals.sent, format),
                    count: totals.sentCodes.length,
                  },
                )
              : `${
                  totals.anomalies.length
                    ? t(
                        totals.anomalies.length > 1
                          ? 'payroll.sheet.anomalies-prefix-many'
                          : 'payroll.sheet.anomalies-prefix-one',
                        { count: totals.anomalies.length },
                      )
                    : ''
                }${t(totals.sentCodes.length > 1 ? 'payroll.sheet.will-send-many' : 'payroll.sheet.will-send-one', {
                  hours: formatSheetHours(totals.sent, format),
                  count: totals.sentCodes.length,
                })}`}
          </span>
        </div>

        <div className="actions">
          {dirty && (
            <>
              <Btn
                type="button"
                big
                onClick={() => {
                  setResult(JSON.parse(JSON.stringify(pristine)));
                  setInvalidCells([]);
                }}
              >
                {t('payroll.sheet.discard')}
              </Btn>
              <Btn type="button" variant="primary" big disabled={saving} onClick={onSave}>
                <FontAwesomeIcon icon={faCheck} style={{ fontSize: 11 }} />
                {t('payroll.sheet.save')}
              </Btn>
            </>
          )}

          {!dirty && !validatedAt && (
            <>
              <Btn type="button" variant="primary" big disabled={validating} onClick={() => onValidate()}>
                <FontAwesomeIcon icon={faCheck} style={{ fontSize: 11 }} />
                {t('payroll.sheet.validate')}
              </Btn>
              {next && (
                <Btn
                  type="button"
                  big
                  disabled={validating}
                  onClick={() => onValidate(true)}
                  style={{ background: 'var(--shy-green-dark)', borderColor: 'var(--shy-green-dark)', color: '#fff' }}
                >
                  {t('payroll.sheet.validate-and-next')}
                  <FontAwesomeIcon icon={faArrowRight} style={{ fontSize: 11 }} />
                </Btn>
              )}
            </>
          )}

          {!dirty && validatedAt && (
            <>
              {/* La periode a bouge depuis la validation : le geste attendu est de
                  revalider, pas de devalider puis revalider. */}
              {drift && (
                <Btn type="button" variant="primary" big disabled={validating} onClick={() => onValidate()}>
                  <FontAwesomeIcon icon={faRotateRight} style={{ fontSize: 11 }} />
                  {t('payroll.sheet.revalidate')}
                </Btn>
              )}
              <Btn type="button" big disabled={invalidating} onClick={() => invalidateTimesheet(mutationPayload)}>
                <FontAwesomeIcon icon={faXmark} style={{ fontSize: 11 }} />
                {t('payroll.sheet.unvalidate')}
              </Btn>
              {/* Une fiche deja validee : ce qui reste a faire, c'est la suivante. */}
              {next && (
                <Btn
                  type="button"
                  big
                  onClick={() => history.push(detailUrlFor(next.recordId))}
                  style={{ background: 'var(--shy-green-dark)', borderColor: 'var(--shy-green-dark)', color: '#fff' }}
                >
                  {t('payroll.sheet.go-next')}
                  <FontAwesomeIcon icon={faArrowRight} style={{ fontSize: 11 }} />
                </Btn>
              )}
            </>
          )}
        </div>
      </ActionBar>
    </Screen>
  );
};

export default SheetScreen;
