import api from '@/api';

/**
 * Verrouillage de la periode de paie.
 *
 * Le back stocke des plages, jamais un verrou par shift : un shift cree apres
 * le verrouillage est couvert lui aussi. La table est en append-only, donc
 * rouvrir une journee ajoute une ligne "unlock" et l'historique reste complet.
 */

export type LockScope = 'planning' | 'clocking';
export type LockCoverage = 'none' | 'partial' | 'full';
export type LockGranularity = 'month' | 'week' | 'day' | 'shift';
export type LockEffect = 'lock' | 'unlock';
export type LockSource = 'manual' | 'closing' | 'export';

export interface LockEntry {
  id: number;
  scope: LockScope;
  granularity: LockGranularity;
  effect: LockEffect;
  source: LockSource;
  startDate: string;
  endDate: string;
  at: string;
  shiftId?: number;
  reason?: string;
  author?: string;
}

export interface LockScopeState {
  scope: LockScope;
  coverage: LockCoverage;
  lockedDays: number;
  totalDays: number;
  /** Etat jour par jour, cle Y-m-d. */
  days: Record<string, boolean>;
  /** Journees rouvertes dans un verrou plus large. */
  exceptions: LockEntry[];
  /** Derniere journee d'une serie verrouillee depuis le 1er : la date butoir. */
  lockedThrough?: string;
}

export interface LockState {
  month: string;
  scopes: Record<LockScope, LockScopeState>;
  history: LockEntry[];
}

export interface LockMonthSummary {
  month: string;
  planning: LockCoverage;
  clocking: LockCoverage;
  lockedPlanningDays: number;
  lockedClockingDays: number;
  totalDays: number;
}

export interface LockYear {
  year: number;
  months: LockMonthSummary[];
}

export interface LockPayload {
  scopes: LockScope[];
  granularity: LockGranularity;
  effect: LockEffect;
  startDate: string;
  endDate: string;
  shiftId?: number;
  source?: LockSource;
  reason?: string;
  /** "Appliquer a tous les etablissements" : le back boucle sur les departements du compte. */
  allDepartments?: boolean;
}

export const getLockState = async (month: string) => {
  const { response } = await api<LockState>(`payroll/locks?month=${month}`);

  return response;
};

export const getLockYear = async (year: number) => {
  const { response } = await api<LockYear>(`payroll/locks/year?year=${year}`);

  return response;
};

/** Tout l'historique du departement, du plus recent au plus ancien. */
export const getLockHistory = async (year?: number) => {
  const { response } = await api<LockEntry[]>(`payroll/locks/history${year ? `?year=${year}` : ''}`);

  return response;
};

/** Renvoie l'etat du mois de `startDate`, deja recalcule. */
export const saveLock = async (payload: LockPayload) => {
  const { response } = await api<LockState>('payroll/locks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};
