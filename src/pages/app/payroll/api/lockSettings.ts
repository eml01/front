import api from '@/api';

/**
 * Qui le verrou de paie bloque, et si le departement l'applique.
 *
 * Tant que `enforced` est faux, le garde cote serveur n'empeche rien et se
 * contente de journaliser ce qu'il aurait refuse : c'est la periode
 * d'observation qui fait remonter les faux positifs avant de bloquer qui que ce
 * soit.
 */

/** Correspond a ressources_params_general.account_type. */
export enum LockRole {
  ADMIN = 1,
  PLANNING = 2,
  EMPLOYEE = 3,
  HR = 4,
}

export interface LockAudienceEntry {
  role?: LockRole;
  userId?: number;
  userName?: string;
  blocked: boolean;
  /** Vrai tant qu'aucune ligne n'existe : la valeur vient du defaut. */
  default: boolean;
}

export interface LockSettings {
  enforced: boolean;
  /** L'export refuse de partir avant la cloture du mois. */
  strictClosing: boolean;
  roles: LockAudienceEntry[];
  users: LockAudienceEntry[];
  /** Un seul fichier de paie pour plusieurs etablissements. */
  multiDepartmentExport: boolean;
  /** La selection dont l'ecran d'export part chaque mois. */
  multiDepartmentExportDepartments: number[];
  /** Les etablissements du compte, vide quand il n'y en a qu'un. */
  availableDepartments: { departmentId: number; name: string; dossier: string }[];
}

export interface LockSettingsPayload {
  enforced?: boolean;
  strictClosing?: boolean;
  roles?: { role: LockRole; blocked: boolean }[];
  users?: { userId: number; blocked: boolean }[];
  multiDepartmentExport?: boolean;
  multiDepartmentExportDepartments?: number[];
}

export const getLockSettings = async () => {
  const { response } = await api<LockSettings>('payroll/locks/settings');

  return response;
};

export const saveLockSettings = async (payload: LockSettingsPayload) => {
  const { response } = await api<LockSettings>('payroll/locks/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

  return response;
};
