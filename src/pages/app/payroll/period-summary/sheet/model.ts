import { TFunction } from 'i18next';
import { IHrSheet, IHrSheetTimesheets } from '@/types/reports/timesheets/sheet.model';
import moment from 'moment';
import { SheetDayLine, dayLines } from './dayLines';

/**
 * Modele de la fiche de prestations pour l'ecran "colonne de codes figee" :
 * on transforme le payload V4 en colonnes (jours, semaines, total) et en
 * lignes groupees par section. Les regles de calcul sont celles de
 * app/reports/hr-sheets — seule la mise en page change.
 */

export type SheetFormat = 'clock' | 'decimal';

/** 7.5 -> "07:30" en horaire, "7,50" en decimal. Heures toujours sur 2 chiffres. */
export const formatSheetHours = (value: number, format: SheetFormat): string => {
  if (format === 'decimal') {
    return value.toFixed(2).replace('.', ',');
  }
  const sign = value < 0 ? '-' : '';
  const absolute = Math.abs(value);
  let hours = Math.floor(absolute);
  let minutes = Math.round((absolute - hours) * 60);
  if (minutes === 60) {
    hours += 1;
    minutes = 0;
  }
  return `${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

export interface SheetDay {
  /** Cle ISO utilisee partout dans le payload. */
  date: string;
  weekdayLabel: string;
  dayLabel: string;
  weekend: boolean;
  /** Jour a regarder : pointage manquant, pointage ouvert, shift trop long. */
  anomaly?: string;
  /** Le planifie sans pointage : un avertissement dans la case du pointe. */
  missingClocking?: boolean;
}

export interface SheetWeek {
  label: string;
  dates: string[];
  /** Index de la colonne de la semaine dans la grille, pour le scroll cible. */
  columnIndex: number;
}

export type SheetCellTone = 'added' | 'deducted' | 'replaced' | undefined;

export interface SheetRow {
  key: string;
  unit?: 'hours' | 'quantity';
  code: string;
  label: string;
  /** Valeurs par date. */
  values: Record<string, number>;
  /** Nuance par date (regles RH : ajoute, deduit, remplace). */
  tones?: Record<string, SheetCellTone>;
  /** Dates modifiees a la main sur la ligne envoyee. */
  modified?: Record<string, boolean>;
  editable?: boolean;
  /** Ligne de la vue inactive (planifie alors qu'on valide le pointage). */
  dimmed?: boolean;
  /** Ligne qui sert de base de calcul a la fiche : elle doit se voir. */
  base?: boolean;
  emphasis?: boolean;
  /** Lignes planifiee et pointee : les shifts ou pointages de chaque jour. */
  lines?: Record<string, SheetDayLine[]>;
}

export type SectionTone = 'prestations' | 'interpreted' | 'dayoffs' | 'sent';

export interface SheetSection {
  key: string;
  label: string;
  tone: SectionTone;
  rows: SheetRow[];
}

export interface SheetModel {
  days: SheetDay[];
  weeks: SheetWeek[];
  sections: SheetSection[];
  monthLabel: string;
  /** Base de calcul de la fiche : planifie ou pointe. */
  base: 'planned' | 'clocked';
  /** Template de la grille : codes, jours, semaines intercalees, total. */
  columns: string[];
  /** Somme par date de toutes les lignes envoyees en paie : la ligne de total du bas. */
  sentByDate: Record<string, number>;
  totals: {
    planned: number;
    clocked: number;
    sent: number;
    contract: number | null;
    workedDays: number;
    notClocked: number;
    anomalies: SheetDay[];
    sentCodes: string[];
  };
}

const isEmptyCell = (cell: unknown): cell is undefined => cell === undefined || typeof cell === 'string';

/** Somme par date d'un bucket { code: { date: { value } } }. */
const mergeByDate = (byCode: Record<string, any> | undefined): Record<string, number> => {
  const merged: Record<string, number> = {};
  Object.values(byCode ?? {}).forEach((dateMap: any) => {
    if (!dateMap || typeof dateMap !== 'object') return;
    Object.entries(dateMap).forEach(([date, cell]: [string, any]) => {
      if (isEmptyCell(cell)) return;
      merged[date] = (merged[date] ?? 0) + (cell.value ?? 0);
    });
  });
  return merged;
};

const unitOf = (dates: Record<string, any> | undefined): 'hours' | 'quantity' =>
  Object.values(dates ?? {}).some((cell: any) => cell?.unit === 'quantity') ? 'quantity' : 'hours';

export const formatSheetValue = (value: number, format: SheetFormat, unit?: string): string =>
  unit === 'quantity' ? String(value) : formatSheetHours(value, format);

const valuesOf = (dateMap: Record<string, any> | undefined): Record<string, number> => {
  const values: Record<string, number> = {};
  Object.entries(dateMap ?? {}).forEach(([date, cell]: [string, any]) => {
    if (isEmptyCell(cell)) return;
    values[date] = cell.value ?? 0;
  });
  return values;
};

const tonesOf = (dateMap: Record<string, any> | undefined): Record<string, SheetCellTone> => {
  const tones: Record<string, SheetCellTone> = {};
  Object.entries(dateMap ?? {}).forEach(([date, cell]: [string, any]) => {
    if (isEmptyCell(cell)) return;
    tones[date] = cell.type;
  });
  return tones;
};

export const sumOver = (values: Record<string, number>, dates: string[]): number =>
  dates.reduce((total, date) => total + (values[date] ?? 0), 0);

interface BuildParams {
  /** Les intitules de section sont traduits par l'appelant, ce module ne connait pas i18n. */
  t: TFunction;
  sheet: IHrSheet;
  /** Le mois de la fiche. En semaines completes, la periode mord sur les mois
   *  voisins : le titre doit rester celui du mois demande. */
  monthKey: string;
  /** Valeurs envoyees en cours d'edition (source de verite de la section Envoye). */
  result: IHrSheetTimesheets;
  clockingEnabled: boolean;
  /** Heures de contrat mensuelles, quand le profil du collaborateur les donne. */
  contractHours: number | null;
}

/**
 * Construit le modele complet. Les codes de RULES sont zero-paddes par le
 * moteur ("023") alors que CODES garde le code brut ("23") : on matche sur
 * les deux, sinon la ligne disparait silencieusement.
 */
export const buildSheetModel = ({
  sheet,
  monthKey,
  result,
  clockingEnabled,
  contractHours,
  t,
}: BuildParams): SheetModel => {
  const rangeStart = moment.unix(sheet.PARAMS.range.start);
  const rangeEnd = sheet.PARAMS.fullmonth
    ? moment.unix(sheet.PARAMS.range.end).endOf('week')
    : moment.unix(sheet.PARAMS.range.end);

  const findCode = (key: string) =>
    sheet.CODES.find((code) => String(code.id) === String(key)) ??
    sheet.CODES.find(
      (code) => /^\d+$/.test(String(code.id)) && /^\d+$/.test(String(key)) && Number(code.id) === Number(key),
    );

  const plannedByDate = mergeByDate(sheet.PLANNED);
  const clockedByDate = mergeByDate(sheet.CLOCKIN);
  const unclosed = ((sheet as any).WARNINGS?.UNCLOSED_CLOCKINGS ?? []) as { startDate?: string }[];

  const days: SheetDay[] = [];
  const weeks: SheetWeek[] = [];
  const columns: string[] = ['236px'];
  let weekDates: string[] = [];

  const cursor = rangeStart.clone();
  while (cursor.isSameOrBefore(rangeEnd, 'day')) {
    const date = cursor.format('YYYY-MM-DD');
    const weekday = cursor.isoWeekday();
    const origins = sheet.ORIGIN?.[date] ?? [];

    // Anomalies : ce que le manager doit aller regarder avant de valider.
    let anomaly: string | undefined;
    if (unclosed.some((entry) => entry.startDate === date)) {
      anomaly = 'Pointage encore ouvert';
    } else if (clockingEnabled && plannedByDate[date] && !clockedByDate[date]) {
      anomaly = 'Pointage manquant';
    } else if (origins.some((origin: any) => parseFloat(String(origin.worktime ?? 0)) >= 24 * 60)) {
      anomaly = 'Prestation de plus de 24 h';
    }

    days.push({
      date,
      weekdayLabel: cursor.format('ddd'),
      dayLabel: cursor.format('DD/MM'),
      weekend: weekday === 6 || weekday === 7,
      anomaly,
      missingClocking: anomaly === 'Pointage manquant',
    });
    columns.push('76px');
    weekDates.push(date);

    cursor.add(1, 'day');

    // Une semaine se ferme le lundi suivant, ou en fin de periode.
    if (cursor.isoWeekday() === 1 || cursor.isAfter(rangeEnd, 'day')) {
      weeks.push({ label: `S${weeks.length + 1}`, dates: weekDates, columnIndex: columns.length });
      columns.push('66px');
      weekDates = [];
    }
  }
  // Le total du mois est fige a droite et porte deux lignes d'en-tete.
  columns.push('116px');

  const dates = days.map((day) => day.date);
  const activeView = sheet.PARAMS.type === 'CLOCKING' ? 'CLOCKIN' : 'PLANNED';
  const baseCode = Object.keys(sheet.PLANNED)[0] ?? Object.keys(sheet.CLOCKIN)[0] ?? '';

  const prestations: SheetRow[] = [
    {
      key: 'planned',
      code: baseCode,
      label: t('payroll.sheet.section-planned'),
      values: plannedByDate,
      lines: dayLines(sheet.ORIGIN as any, 'PLANNED'),
      dimmed: activeView === 'CLOCKIN',
      base: activeView === 'PLANNED',
    },
  ];
  if (clockingEnabled) {
    prestations.push({
      key: 'clocked',
      code: baseCode,
      label: t('payroll.sheet.section-clocked'),
      values: clockedByDate,
      lines: dayLines(sheet.ORIGIN as any, 'CLOCKIN'),
      dimmed: activeView === 'PLANNED',
      base: activeView === 'CLOCKIN',
    });
  }

  const rules = (sheet.RULES?.[activeView] ?? {}) as Record<string, any>;
  const interpreted: SheetRow[] = Object.keys(rules)
    .map((key) => {
      const code = findCode(key);
      if (!code) return null;
      return {
        key: `rule-${code.id}`,
        code: code.id,
        label: code.name,
        unit: unitOf(rules[key]),
        values: valuesOf(rules[key]),
        tones: tonesOf(rules[key]),
      };
    })
    .filter((row): row is SheetRow => row !== null);

  const dayoffs: SheetRow[] = Object.keys(sheet.DAYOFF ?? {})
    .map((key) => {
      const code = findCode(key);
      if (!code) return null;
      return {
        key: `dayoff-${code.id}`,
        code: code.id,
        label: code.name,
        values: valuesOf(sheet.DAYOFF[key]),
      };
    })
    .filter((row): row is SheetRow => row !== null);

  const sent: SheetRow[] = Object.keys(result)
    .sort()
    .map((key) => {
      const code = findCode(key);
      if (!code) return null;

      const values = valuesOf(result[key]);
      const serverValues = valuesOf(sheet.TIMESHEETS?.[key]);
      const modified: Record<string, boolean> = {};

      // Modifications deja enregistrees, telles que le moteur les a marquees.
      Object.keys(sheet.MODIFIED?.[code.id] ?? {}).forEach((date) => {
        modified[date] = true;
      });
      // Saisie en cours : elle doit se voir tout de suite, pas seulement
      // apres enregistrement.
      Object.entries(values).forEach(([date, value]) => {
        if (serverValues[date] !== value) modified[date] = true;
      });

      return {
        key: `sent-${code.id}`,
        code: code.id,
        label: code.name,
        values,
        modified: unitOf(result[key]) === 'quantity' ? {} : modified,
        unit: unitOf(result[key]),
        editable: unitOf(result[key]) !== 'quantity',
        emphasis: true,
      };
    })
    .filter((row): row is SheetRow => row !== null);

  const sections: SheetSection[] = [
    { key: 'prestations', label: 'Prestations', tone: 'prestations', rows: prestations },
  ];
  if (interpreted.length) {
    sections.push({
      key: 'interpreted',
      label: t('payroll.sheet.section-interpreted'),
      tone: 'interpreted',
      rows: interpreted,
    });
  }
  if (dayoffs.length) {
    sections.push({ key: 'dayoffs', label: 'Absences', tone: 'dayoffs', rows: dayoffs });
  }
  sections.push({ key: 'sent', label: t('payroll.sheet.section-sent'), tone: 'sent', rows: sent });

  const workedByDate = activeView === 'CLOCKIN' ? clockedByDate : plannedByDate;

  // Total de la section envoyee en paie, jour par jour : c'est ce qui part au
  // secretariat social, donc le seul cumul qui a un sens (additionner planifie,
  // pointe et absences compterait deux fois les memes heures).
  const sentByDate: Record<string, number> = {};
  sent.forEach((row) => {
    if (row.unit === 'quantity') return;
    Object.entries(row.values).forEach(([date, value]) => {
      sentByDate[date] = (sentByDate[date] ?? 0) + value;
    });
  });

  return {
    days,
    weeks,
    sections,
    columns,
    sentByDate,
    monthLabel: moment(monthKey, 'YYYY-MM').format('MMMM YYYY'),
    base: activeView === 'CLOCKIN' ? 'clocked' : 'planned',
    totals: {
      planned: sumOver(plannedByDate, dates),
      clocked: sumOver(clockedByDate, dates),
      sent: sumOver(sentByDate, dates),
      contract: contractHours,
      workedDays: dates.filter((date) => (workedByDate[date] ?? 0) > 0).length,
      // Heures planifiees restees sans pointage : la part de l'ecart qui
      // vient d'un oubli, pas d'un depassement.
      notClocked: dates.reduce(
        (total, date) => total + (plannedByDate[date] && !clockedByDate[date] ? plannedByDate[date] : 0),
        0,
      ),
      anomalies: days.filter((day) => day.anomaly),
      sentCodes: sent.map((row) => row.code),
    },
  };
};
