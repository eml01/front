import apiV3 from '@/api/v3';
import { PayrollLevel } from '@/types/department.model';
import apiV4 from '@/api';
import moment from 'moment';

/**
 * Cloture de la paie.
 *
 * L'ecran ne calcule rien : le back compose les familles de controle depuis ce
 * qui existe deja (pre-vol de paie, verrous, couverture dimona) et le moteur de
 * conformite V3 fournit les anomalies de pointage. Chaque probleme porte donc
 * soit un ecran qui sait le corriger, soit une derogation tracee.
 */

export type ClosingCheckCode =
  | 'timesheet_not_validated'
  | 'missing_contract'
  | 'missing_ssa_number'
  | 'unmapped_code'
  | 'no_partner'
  | 'week_not_locked'
  | 'dimona_missing'
  | 'dimona_without_work'
  | 'clocking_not_closed'
  | 'clocking_spanning_two_days'
  | 'clocking_overlap'
  | 'clocking_anomaly'
  | 'shift_without_clocking'
  | 'contract_number_mismatch'
  | 'group_department_not_ready';

export interface ClosingSubject {
  recordId: number | null;
  name: string | null;
  detail: string | null;
  /** Jour concerne, sur les controles de pointage : il ouvre la bonne page de pointages. */
  date?: string | null;
  /** Pointage vise, sur les controles de pointage : de quoi le corriger sans quitter l'ecran. */
  clockingId?: number | null;
  /** Shift planifie que personne n'a pointe : la journee vaut zero heure en paie tant qu'il manque. */
  shiftId?: number | null;
  /** Fin du shift planifie, la seule heure de fin defendable pour un pointage jamais ferme. */
  plannedEnd?: string | null;
  /** Debut du shift planifie, pour lire l'heure proposee en connaissance de cause. */
  plannedStart?: string | null;
  /** Debut du pointage : ce qui permet de decider si l'heure saisie tombe le lendemain. */
  clockingStart?: string | null;
  /** Fin du pointage, quand il en a une. */
  clockingEnd?: string | null;
  /**
   * Le pointage que celui-ci chevauche, avec ses heures.
   *
   * Deux pointages sont en cause et seul l'etablissement sait lequel est le vrai :
   * l'ecran propose donc une suppression par pointage, chacune nommee par ses heures.
   */
  otherClockingId?: number | null;
  otherStart?: string | null;
  otherEnd?: string | null;
  /** Le numero national se saisit ici, sur ce sujet la. */
  fixable?: boolean;
  /**
   * Controle des codes non reconnus : les heures perdues par code.
   *
   * "Des heures sous un code non reconnu" ne dit pas lequel, et le gerant ne peut
   * rien corriger sans le savoir.
   */
  codes?: Record<string, number>;
  /** Les memes heures par journee, parce que la correction se fait sur un jour. */
  codeDates?: Record<string, Record<string, number>>;
  /** La declaration visee, sur le controle des dimona sans prestation. */
  dimonaId?: number | null;
  /** Une annulation est deja partie : le back la relit, elle survit au rechargement. */
  cancellationRequested?: boolean;
  /** La personne a ete desactivee depuis : ses journees restent dues, pas son acces. */
  deactivated?: boolean;
}

export interface ClosingWaiverTrace {
  id: number;
  recordId: number | null;
  reason: string;
  author: string | null;
  createdAt: string;
}

export interface ClosingCheck {
  check: ClosingCheckCode;
  count: number;
  blocking: boolean;
  /** Le back decide si un humain peut passer outre : l'ecran ne le devine pas. */
  waivable: boolean;
  waived: boolean;
  detail: string | null;
  subjects: ClosingSubject[];
  waivers?: ClosingWaiverTrace[];
}

/**
 * Un lot : un groupe nomme, cloture et exporte a part.
 *
 * Les clients envoient rarement la paie en une fois (les etudiants d'abord, les
 * fixes ensuite). Le mois est cloture quand plus personne n'est hors lot.
 */
export interface ClosingBatch {
  id: number;
  name: string;
  recordIds: number[];
  people: { recordId: number; name: string | null }[];
  closedAt: string | null;
  closedBy: string | null;
  /** Dernier export ayant porte ce lot, et son identifiant. */
  exportedAt: string | null;
  exportId: number | null;
}

export interface ClosingState {
  period: string;
  departmentId: number;
  closeable: boolean;
  blockingCount: number;
  warningCount: number;
  waivedCount: number;
  partnerName: string | null;
  /** La reference du dossier chez le secretariat social. */
  partnerRef: string | null;
  checks: ClosingCheck[];
  closedAt: string | null;
  closedBy: string | null;
  /** Le lot affiche, null quand l'etat porte sur tout le mois. */
  batchId: number | null;
  batches: ClosingBatch[];
  /** Les personnes du mois qui ne sont dans aucun lot. */
  unbatched: { recordId: number; name: string | null }[];
  /** Le compte applique ses verrous : sinon l'ecran n'a rien a montrer la-dessus. */
  lockEnforced: boolean;
  /** L'export est refuse tant que le mois n'est pas cloture. */
  strictClosing: boolean;
  lastClosedPeriod: string | null;
  weeksTotal: number;
  weeksLocked: number;
  lockedThrough: string | null;
  /**
   * Jusqu'ou va la personne qui lit : l'ecran n'offre que ce qu'elle peut faire.
   *
   * Lu ici plutot que sur l'etablissement parce que c'est l'endpoint qui refusera
   * l'acte : les deux disent la meme chose, celui-ci ne peut pas etre en retard.
   */
  level: PayrollLevel;
}

export const getClosingState = async (month: string, batchId?: number | null) => {
  const { response } = await apiV4<ClosingState>(
    `payroll/closing?month=${month}${batchId ? `&batchId=${batchId}` : ''}`,
  );

  return response;
};

/** Un lot se cree avec un nom et les personnes qu'il couvre. */
export const createBatch = async (month: string, name: string, recordIds: number[]) => {
  const { response } = await apiV4<ClosingState>('payroll/closing/batches', {
    method: 'POST',
    body: JSON.stringify({ month, name, recordIds }),
  });

  return response;
};

export const updateBatch = async (id: number, month: string, name: string, recordIds: number[]) => {
  const { response } = await apiV4<ClosingState>(`payroll/closing/batches/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ month, name, recordIds }),
  });

  return response;
};

export const closeBatch = async (id: number, month: string) => {
  const { response } = await apiV4<ClosingState>(`payroll/closing/batches/${id}/close`, {
    method: 'POST',
    body: JSON.stringify({ month }),
  });

  return response;
};

export const reopenBatch = async (id: number, month: string) => {
  const { response } = await apiV4<ClosingState>(`payroll/closing/batches/${id}/reopen`, {
    method: 'POST',
    body: JSON.stringify({ month }),
  });

  return response;
};

export const deleteBatch = async (id: number, month: string) => {
  const { response } = await apiV4<ClosingState>(`payroll/closing/batches/${id}?month=${month}`, {
    method: 'DELETE',
  });

  return response;
};

export interface WaivePayload {
  month: string;
  check: ClosingCheckCode;
  reason: string;
  recordId?: number | null;
  subjectId?: number | null;
}

/** Une derogation se justifie : le motif part avec elle et reste affiche. */
export const waiveCheck = async (payload: WaivePayload) => {
  const { response } = await apiV4<ClosingState>('payroll/closing/waivers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};

export const revokeWaiver = async (id: number) => {
  const { response } = await apiV4<ClosingState>(`payroll/closing/waivers/${id}`, { method: 'DELETE' });

  return response;
};

export const closePeriod = async (month: string) => {
  const { response } = await apiV4<ClosingState>('payroll/closing', {
    method: 'POST',
    body: JSON.stringify({ month }),
  });

  return response;
};

export const reopenPeriod = async (month: string, reason: string) => {
  const { response } = await apiV4<ClosingState>('payroll/closing/reopen', {
    method: 'POST',
    body: JSON.stringify({ month, reason }),
  });

  return response;
};

/**
 * Corriger un pointage depuis la cloture, avec les endpoints que la page des
 * pointages utilise deja : le meme controleur, donc le meme journal de
 * modifications et le meme refus si la periode est verrouillee.
 */
export const closeClockingAt = async (id: number, end: string) => {
  await apiV3(`v3/clockings/${id}`, {
    method: 'PATCH',
    // Le controleur attend des timestamps UNIX et `update: true` pour passer par le
    // journal des modifications, exactement comme la modale de conformite.
    body: JSON.stringify({ id, update: true, end: moment(end).unix(), modifyComment: 'Cloture de la paie' }),
  });
};

export const deleteClocking = async (id: number) => {
  await apiV3(`v3/clockings/${id}`, { method: 'DELETE' });
};

/**
 * Completer le numero national depuis la cloture. Endpoint etroit : la mise a jour
 * complete du profil exige un nom, un telephone et une langue que cet ecran n'a pas.
 */
/**
 * Annuler une dimona depuis la cloture, avec l'endpoint de l'ecran dimona : il
 * envoie une annulation a l'ONSS, et route vers la V4 quand le compte y est.
 */
export const cancelDimona = async (dimonaId: number) => {
  await apiV3(`v3/dimona/${dimonaId}`, { method: 'DELETE' });
};

/**
 * Le numero de contrat du secretariat social, pour le mois en cours de cloture.
 *
 * Le mois voyage avec : le numero n'est pas une propriete de la personne, il vit sur
 * une ligne avec une periode de validite, et c'est celle qui couvre ce mois-la que
 * le back remplit.
 */
export const saveContractNumber = async (
  recordId: number,
  contractNumber: string,
  month: string,
  departmentId: number,
) => {
  await apiV4(`profiles/${recordId}/contract-number`, {
    method: 'PATCH',
    body: JSON.stringify({ contractNumber, month, departmentId }),
  });
};

export const saveNationalNumber = async (recordId: number, nationalNumber: string) => {
  // Les routes profil se lient sur le record id, pas sur l'id de la table profiles.
  await apiV4(`profiles/${recordId}/national-number`, {
    method: 'PATCH',
    body: JSON.stringify({ nationalNumber }),
  });
};

/**
 * Anomalies de pointage : elles viennent du moteur de conformite V3, celui que
 * le planning utilise deja. Les ecarter la-bas les ecarte ici aussi, puisque
 * ses mises de cote sont persistees.
 */
export interface ClockingAnomalySummary {
  critical: number;
  warning: number;
  total: number;
  byCode: { code: string; count: number; severity: string }[];
  /**
   * Le moteur de conformite est desactivable par compte. Quand il l'est, il ne
   * renvoie aucune anomalie : c'est "non verifie", pas "rien a signaler", et
   * l'ecran doit dire lequel des deux.
   */
  disabled: boolean;
}

export const getClockingAnomalies = async (start: string, end: string): Promise<ClockingAnomalySummary> => {
  const { response } = await apiV3<{
    counts?: { critical: number; warning: number };
    anomalies?: { code: string; severity: string }[];
    disabled?: boolean;
  }>('v3/compliance/check', {
    method: 'POST',
    body: JSON.stringify({ start_date: start, end_date: end }),
  });

  // Les pointages non fermes sont desormais etablis par la cloture elle-meme, qui les
  // voit meme quand la conformite est coupee. Les compter ici les afficherait deux fois.
  const anomalies = (response.anomalies ?? []).filter((anomaly) => anomaly.code !== 'CLOCKING_NOT_TERMINATED');
  const grouped = new Map<string, { code: string; count: number; severity: string }>();

  anomalies.forEach((anomaly) => {
    const current = grouped.get(anomaly.code);
    grouped.set(anomaly.code, {
      code: anomaly.code,
      severity: anomaly.severity,
      count: (current?.count ?? 0) + 1,
    });
  });

  return {
    critical: response.counts?.critical ?? 0,
    warning: response.counts?.warning ?? 0,
    total: anomalies.length,
    byCode: [...grouped.values()].sort((left, right) => right.count - left.count),
    disabled: response.disabled === true,
  };
};
