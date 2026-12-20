import api from '@/api';
import { PayrollLevel } from '@/types/department.model';

/**
 * Qui prepare la paie d'un etablissement et qui la transmet.
 *
 * Un defaut par role, avec la possibilite de descendre jusqu'a une personne :
 * une venue a toujours l'admin qui ne fait que preparer, ou le planning qui est
 * en fait celui qui envoie le fichier. Aucune ligne ecrite veut dire "responsable"
 * pour tout manager, soit l'onglet Paie tel qu'il etait avant ce reglage.
 */

/** Correspond a ressources_params_general.account_type. */
export enum PayrollRole {
  ADMIN = 1,
  PLANNING = 2,
  EMPLOYEE = 3,
  HR = 4,
  PARTNER = 5,
}

export interface PayrollLevelEntry {
  role?: PayrollRole;
  userId?: number;
  userName?: string;
  level: PayrollLevel;
  /** Vrai tant qu'aucune ligne n'existe : la valeur vient du defaut. */
  default: boolean;
  /**
   * Combien de personnes portent ce role dans l'etablissement.
   *
   * Zero veut dire que le niveau donne a ce role ne repose sur personne : la venue
   * n'aurait aucun responsable, et la sauvegarde est refusee. Absent sur une
   * personne, qui en est une par definition.
   */
  holders?: number;
}

export interface PayrollLevelSettings {
  roles: PayrollLevelEntry[];
  users: PayrollLevelEntry[];
  /** Les etablissements du compte, vide quand il n'y en a qu'un. */
  availableDepartments: { departmentId: number; name: string }[];
}

export interface PayrollLevelSettingsPayload {
  roles?: { role: PayrollRole; level: PayrollLevel }[];
  users?: { userId: number; level: PayrollLevel }[];
  /** Ecrire le meme reglage sur tous les etablissements du compte. */
  applyToAllDepartments?: boolean;
}

export const getLevelSettings = async () => {
  const { response } = await api<PayrollLevelSettings>('payroll/levels/settings');

  return response;
};

export const saveLevelSettings = async (payload: PayrollLevelSettingsPayload) => {
  const { response } = await api<PayrollLevelSettings>('payroll/levels/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

  return response;
};
