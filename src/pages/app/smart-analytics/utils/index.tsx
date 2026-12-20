import moment, { Moment } from 'moment';
import { TFunction } from 'i18next';
import { AccountLevel, DateLevel, V4AccountsForUser, V4SmartAnalyticsResponse } from '../types';

/**
 * Periode precedente = meme periode N-1 (annee precedente).
 * Ex: 2026-01-01 -> 2026-05-31 => 2025-01-01 -> 2025-05-31.
 *
 * Plus parlant pour le saisonnier (janvier compare a janvier) qu'un trailing
 * window de meme duree.
 */
export const getPreviousPeriod = (startDate: string, endDate: string): { startDate: string; endDate: string } => {
  if (!startDate || !endDate) return { startDate: '', endDate: '' };
  const start = moment(startDate);
  const end = moment(endDate);
  if (!start.isValid() || !end.isValid() || end.isBefore(start)) return { startDate: '', endDate: '' };
  return {
    startDate: start.clone().subtract(1, 'year').format('YYYY-MM-DD'),
    endDate: end.clone().subtract(1, 'year').format('YYYY-MM-DD'),
  };
};

/**
 * Verifie que la periode precedente est exploitable pour comparer :
 * - elle doit avoir au moins 1 record
 * - elle doit avoir au moins autant de records que la periode courante
 *   (sinon les data sont incompletes et le % d'evolution serait fausse).
 */
export const arePeriodsComparable = <T,>(current?: T[], previous?: T[]): boolean => {
  const currentLen = current?.length ?? 0;
  const previousLen = previous?.length ?? 0;
  return currentLen > 0 && previousLen >= currentLen;
};

/**
 * Calcul d'evolution en pourcentage entre 2 valeurs.
 * `goodDirection` = 'up' si une augmentation est positive (CA, productivite),
 * 'down' si une augmentation est negative (couts).
 *
 * La direction de la fleche reflete la couleur (green = good = up, red = bad
 * = down) plutot que le sens numerique. Ainsi un cout qui baisse de 5%
 * (good) affiche une fleche verte vers le haut, et un cout qui monte de 5%
 * (bad) une fleche rouge vers le bas.
 *
 * Retourne {} si la valeur precedente est 0 (evolution non calculable).
 */
export const computeEvolution = (
  current: number,
  previous: number,
  goodDirection: 'up' | 'down' = 'up',
): { evolution?: number; evolutionColor?: 'green' | 'red'; evolutionDirection?: 'up' | 'down' } => {
  if (!previous || previous === 0) return {};
  const pct = ((current - previous) / previous) * 100;
  const numericalDirection: 'up' | 'down' = pct >= 0 ? 'up' : 'down';
  const isGood = numericalDirection === goodDirection;
  return {
    evolution: Math.abs(Math.round(pct * 10) / 10),
    evolutionColor: isGood ? 'green' : 'red',
    evolutionDirection: isGood ? 'up' : 'down',
  };
};

export const parsePeriod = (period: string | null | undefined, dateLevel: DateLevel): Moment => {
  if (!period) {
    return moment.invalid();
  }

  switch (dateLevel) {
    case 'week':
      return moment(period, 'GGGG-[W]WW', true);
    case 'month':
      return moment(period, 'YYYY-MM', true);
    case 'year':
      return moment(period, 'YYYY', true);
    case 'date':
    default:
      return moment(period, 'YYYY-MM-DD', true);
  }
};

export const formatPeriod = (period: string | null | undefined, dateLevel: DateLevel, format: string): string => {
  const m = parsePeriod(period, dateLevel);
  return m.isValid() ? m.format(format) : '';
};

export const PASTEL_COLORS = [
  '#818CF8', // indigo
  '#34D399', // emerald
  '#FB923C', // orange
  '#F472B6', // pink
  '#A78BFA', // violet
  '#22D3EE', // cyan
  '#FBBF24', // amber
  '#F87171', // red
  '#2DD4BF', // teal
  '#E879F9', // fuchsia
  '#38BDF8', // sky
  '#4ADE80', // green
];

export const WIDGET_THEMES = [
  { bg: '#EEF4FF', border: '#818CF8', accent: '#4F46E5' },
  { bg: '#ECFDF5', border: '#34D399', accent: '#059669' },
  { bg: '#FFF7ED', border: '#FB923C', accent: '#EA580C' },
  { bg: '#FDF2F8', border: '#F472B6', accent: '#DB2777' },
  { bg: '#F5F3FF', border: '#A78BFA', accent: '#7C3AED' },
  { bg: '#ECFEFF', border: '#22D3EE', accent: '#0891B2' },
];

export const dateLevelOptions = (t: TFunction) => [
  {
    label: t('GLOBAL.DAY'),
    value: 'date',
  },
  {
    label: t('GLOBAL.WEEK'),
    value: 'week',
  },
  {
    label: t('GLOBAL.MONTH'),
    value: 'month',
  },
  {
    label: t('GLOBAL.YEAR'),
    value: 'year',
  },
];

export const accountLevelOptions = (t: TFunction) => [
  {
    value: 'section',
    label: t('GLOBAL.SECTION'),
  },
  {
    value: 'department',
    label: t('GLOBAL.DEPARTMENT'),
  },
  {
    value: 'account',
    label: t('GLOBAL.ACCOUNT'),
  },
];

export const getNameByIds = (accounts: V4AccountsForUser) => {
  const nameByIds: { [key: string]: string } = {};

  accounts?.forEach((a) => {
    nameByIds[a.id] = a.company;
    a.departments.forEach((d) => {
      nameByIds[d.id] = d.company;
      d.sections.forEach((s) => {
        nameByIds[s.id] = s.name;
      });
    });
  });

  return nameByIds;
};

export const getFlattenData: <T>(data: V4SmartAnalyticsResponse<T> | null, accountLevel: AccountLevel) => any = (
  data,
  accountLevel,
) => {
  return data
    ?.map((d) => {
      switch (accountLevel) {
        case 'account':
          return d.accounts;
        case 'department':
          return d.accounts.map((a) => a.departments);
        case 'section':
          return d.accounts.map((a) => a.departments.map((dp) => dp.sections));
      }
    })
    ?.flat(Infinity);
};

/**
 * Champs qui se lisent en deux versions, reelle et previsionnelle, de la meme
 * grandeur. Quand l'un d'eux est choisi pour le graphique on trace les deux
 * courbes plutot que la comparaison N-1 : l'ecart entre le planning et ce qui a
 * reellement ete preste se lit sur la meme periode, pas d'une annee a l'autre.
 *
 * `salaryCostComparison` n'est pas une colonne du tableau, c'est une entree de
 * menu qui n'existe que pour ce graphique compare.
 */
export const SALARY_COST_COMPARISON_FIELD = 'salaryCostComparison';

export const COMPARISON_GRAPH_FIELDS: Record<string, { real: string; planned: string }> = {
  [SALARY_COST_COMPARISON_FIELD]: { real: 'totalSalaryCost', planned: 'plannedSalaryCost' },
  totalSalaryCost: { real: 'totalSalaryCost', planned: 'plannedSalaryCost' },
  plannedSalaryCost: { real: 'totalSalaryCost', planned: 'plannedSalaryCost' },
  averageCostRatioPercentage: { real: 'averageCostRatioPercentage', planned: 'plannedCostRatioPercentage' },
  plannedCostRatioPercentage: { real: 'averageCostRatioPercentage', planned: 'plannedCostRatioPercentage' },
};

/** Regroupe les valeurs d'un champ par entite (compte, departement ou section). */
export const getSeriesByEntity = (
  data: any,
  accountLevel: AccountLevel,
  idField: string,
  field: string,
): Record<string, number[]> =>
  getFlattenData(data, accountLevel)?.reduce((acc: Record<string, number[]>, curr: any) => {
    const key = curr[idField];
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(curr[field]);
    return acc;
  }, {} as Record<string, number[]>);

export const getAccountSelectOptions = (
  accounts: V4AccountsForUser,
  accountLevel: AccountLevel,
  filterValue: string,
) => {
  switch (accountLevel) {
    case 'account':
      return accounts
        .filter((a) => a.company.toLowerCase().includes(filterValue))
        .map((a) => ({ key: a.id, label: a.company }))
        .sort((a, b) => a.label.localeCompare(b.label));

    case 'department':
      return accounts
        .map((a) => ({
          key: a.id,
          label: a.company,
          type: 'group',
          children: a.departments
            .filter((d) => d.company.toLowerCase().includes(filterValue))
            .map((d) => ({
              key: d.id,
              label: d.company,
            }))
            .sort((a, b) => a.label.localeCompare(b.label)),
        }))
        .sort((a, b) => a.label.localeCompare(b.label));

    case 'section':
      return accounts
        .flatMap((a) => a.departments)
        .map((d) => ({
          key: d.id,
          label: d.company,
          type: 'group',
          children: d.sections
            .filter((s) => s.name.toLowerCase().includes(filterValue))
            .map((s) => ({
              key: s.id,
              label: s.name,
            }))
            .sort((a, b) => a.label.localeCompare(b.label)),
        }))
        .filter((g) => g.children.length > 0)
        .sort((a, b) => a.label.localeCompare(b.label));
  }
};

export const getAccountIdsForEachLevel = (
  accounts: V4AccountsForUser,
  accountLevel: AccountLevel,
  selectedIds: string[],
) => {
  switch (accountLevel) {
    case 'account':
      const selectedAccounts = accounts.filter((a) => selectedIds.includes(a.id));
      return {
        accountIds: selectedIds,
        departmentIds: selectedAccounts.flatMap((a) => a.departments).map((d) => d.id),
        sectionIds: selectedAccounts.flatMap((a) => a.departments.flatMap((d) => d.sections)).map((s) => s.id),
      };

    case 'department':
      return {
        accountIds: accounts.filter((a) => a.departments.some((d) => selectedIds.includes(d.id))).map((d) => d.id),
        departmentIds: selectedIds,
        sectionIds: accounts
          .flatMap((a) => a.departments)
          .filter((d) => selectedIds.includes(d.id))
          .flatMap((d) => d.sections)
          .map((d) => d.id),
      };

    case 'section':
      return {
        accountIds: accounts
          .filter((a) => a.departments.some((d) => d.sections.some((s) => selectedIds.includes(s.id))))
          .map((a) => a.id),
        departmentIds: accounts
          .flatMap((a) => a.departments)
          .filter((d) => d.sections.some((s) => selectedIds.includes(s.id)))
          .map((d) => d.id),
        sectionIds: selectedIds,
      };
  }
};
