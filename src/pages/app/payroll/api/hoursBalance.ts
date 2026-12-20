import apiV3 from '@/api/v3';

/**
 * Balance d'heures : le recap du compteur d'heures supplementaires, une ligne
 * par personne, pour l'etablissement actif.
 *
 * La verite reste la fiche du collaborateur (onglet Compteurs > Heures
 * supplementaires) : le back renvoie soit le cumul deja materialise, soit le
 * resultat du meme calcul que cet onglet. Rien n'est recalcule ici.
 */

/** D'ou vient le chiffre de la ligne. `pending` = pas encore calcule. */
export type BalanceOrigin = 'stored' | 'live' | 'pending';

export interface BalanceRow {
  recordId: number;
  name: string;
  initials: string;
  statusName: string | null;
  /** Reglage du compteur sur la fiche, normalise (planning_default, clocking_contract_hr, plan_clock...). */
  counterSource: string;
  /** Heures prises en compte : planning, pointage, ou l'ecart des deux. */
  counterBasis: 'planning' | 'clocking' | 'plan_clock';
  /** Compteur en heures decimales, null si pas encore calcule. */
  counterHours: number | null;
  origin: BalanceOrigin;
  updatedAt: string | null;
  periodEnd: string;
  remainingWeeks: number;
  remainingDays: number;
  /** A lisser chaque semaine pour revenir a zero avant la fin de periode. */
  weeklyDeltaHours: number | null;
  alert: boolean;
}

export interface BalanceResponse {
  departmentId: number;
  date: string;
  year: number;
  week: number;
  period: { start: string; end: string };
  alertHours: number;
  /** Nombre de lignes encore a calculer, a proposer via le rafraichissement. */
  pending: number;
  /** Le filtre "on compte les heures supp" est-il applique. */
  countingOnly: boolean;
  /** Fiches laissees de cote par ce filtre : jamais de disparition muette. */
  notCounted: number;
  computedLive: number;
  rows: BalanceRow[];
}

export interface BalanceRefreshResponse {
  refreshed: number;
  remaining: number;
}

export interface BalanceQuery {
  date: string;
  search?: string;
  activeContractsOnly?: boolean;
  /** Ne garder que ceux dont la fiche dit qu'on compte leurs heures supp. */
  countingOnly?: boolean;
}

const toQuery = ({ date, search, activeContractsOnly, countingOnly }: BalanceQuery) => {
  const params = new URLSearchParams({ date });

  if (search) params.append('search', search);
  if (activeContractsOnly === false) params.append('activeContractsOnly', '0');
  if (countingOnly === false) params.append('countingOnly', '0');

  return params.toString();
};

export const getHoursBalance = async (query: BalanceQuery) => {
  const { response } = await apiV3<BalanceResponse>(`v3/counters/balance?${toQuery(query)}`);

  return response;
};

/** Materialise un paquet de compteurs manquants et dit combien il en reste. */
export const refreshHoursBalance = async (query: BalanceQuery) => {
  const { response } = await apiV3<BalanceRefreshResponse>(`v3/counters/balance/refresh?${toQuery(query)}`, {
    method: 'POST',
  });

  return response;
};

export interface BalanceDetailRow {
  recordId: number;
  name: string;
  initials: string;
  counterSource: string;
  counterBasis: 'planning' | 'clocking' | 'plan_clock';
  clocked: number;
  planned: number;
  absences: number;
  holidays: number;
  holidaysWorked: number;
  contract: number;
  recovered: number;
  overtime: number;
  /** Instantane de la cloture precedente, null tant que la cloture n'existe pas. */
  previousClosing: number | null;
}

export interface BalanceDetailsResponse {
  departmentId: number;
  month: string;
  start: string;
  end: string;
  /** Lignes non montrees, pour ne jamais tronquer en silence. */
  truncated: number;
  countingOnly: boolean;
  notCounted: number;
  rows: BalanceDetailRow[];
}

export const getHoursBalanceDetails = async (
  month: string,
  options: { search?: string; activeContractsOnly?: boolean; countingOnly?: boolean } = {},
) => {
  const params = new URLSearchParams({ month });

  if (options.search) params.append('search', options.search);
  if (options.activeContractsOnly === false) params.append('activeContractsOnly', '0');
  if (options.countingOnly === false) params.append('countingOnly', '0');

  const { response } = await apiV3<BalanceDetailsResponse>(`v3/counters/balance/details?${params.toString()}`);

  return response;
};

/** Ce qui a filtre l'ecran, transmis tel quel pour que le fichier lui ressemble. */
export interface BalanceExportQuery extends BalanceQuery {
  /** Mois du tableau de detail, quand il ne suit plus la date de reference. */
  month?: string;
  /** Format d'heures affiche : decimal (7,60) ou horaire (7:36). */
  format?: string;
  /** Colonne de tri en cours, et son sens. */
  sort?: string | null;
  direction?: string;
}

const toExportQuery = ({
  date,
  month,
  search,
  activeContractsOnly,
  countingOnly,
  format,
  sort,
  direction,
}: BalanceExportQuery) => {
  const params = new URLSearchParams({ date });

  if (month) params.append('month', month);
  if (search) params.append('search', search);
  if (activeContractsOnly === false) params.append('activeContractsOnly', '0');
  if (countingOnly === false) params.append('countingOnly', '0');
  if (format) params.append('format', format);
  if (sort) {
    params.append('sort', sort);
    if (direction) params.append('direction', direction);
  }

  return params.toString();
};

/** La balance en Excel : un onglet Apercu, un onglet Details. */
export const getHoursBalanceExcel = async (query: BalanceExportQuery) => {
  const { response } = await apiV3<Blob>(`v3/counters/balance/export/xlsx?${toExportQuery(query)}`, {
    responseType: 'blob',
  });

  return response;
};

/** La meme balance en PDF, paysage, dans la lecture de l'ecran. */
export const getHoursBalancePdf = async (query: BalanceExportQuery) => {
  const { response } = await apiV3<Blob>(`v3/counters/balance/export/pdf?${toExportQuery(query)}`, {
    responseType: 'blob',
  });

  return response;
};
