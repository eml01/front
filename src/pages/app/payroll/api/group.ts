import apiV4 from '@/api';

/**
 * L'etat du mois sur tous les etablissements du compte.
 *
 * Un groupe valide et cloture etablissement par etablissement : sans cette vue,
 * savoir ce qui reste demande d'ouvrir chaque etablissement l'un apres l'autre.
 * Le dossier employeur est porte ici parce que c'est lui qui decide si deux
 * etablissements peuvent partir dans le meme fichier.
 */

export interface GroupDepartmentState {
  departmentId: number;
  name: string;
  /** L'etablissement sur lequel on se trouve. */
  current: boolean;
  employees: number;
  validated: number;
  closedAt: string | null;
  closedBy: string | null;
  exportedAt: string | null;
  exportId: number | null;
  partnerId: number | null;
  partnerName: string | null;
  partnerRef: string | null;
  /** Dans la selection multi-etablissements enregistree dans les parametres. */
  exportedTogether: boolean;
}

export interface GroupPayrollState {
  period: string;
  accountId: number;
  currentDepartmentId: number;
  departments: GroupDepartmentState[];
  /** Nombre de dossiers employeur distincts : un fichier par dossier. */
  dossiers: number;
  /**
   * Le compte transmet la paie de plusieurs etablissements dans un seul fichier.
   *
   * Desactive, un export porte l'etablissement d'ou il part : il n'y a pas de
   * perimetre a proposer, et le faire croire serait faux.
   */
  multiDepartmentExport: boolean;
}

export const getGroupState = async (month: string) => {
  const { response } = await apiV4<GroupPayrollState>(`payroll/group-state?month=${month}`);

  return response;
};

/** La cle du dossier employeur d'un etablissement. */
export const dossierKey = (department: GroupDepartmentState): string =>
  `${department.partnerId ?? 0}/${department.partnerRef ?? ''}`;
