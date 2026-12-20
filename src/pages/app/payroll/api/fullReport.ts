import apiV4 from '@/api';

/**
 * Rapport complet : une lecture « fiche de paie » de la fiche de prestations,
 * jour par jour, pour une ou plusieurs personnes sur la meme page.
 *
 * Le back ne recalcule rien : il reprojette le payload de la fiche V4, celui
 * que l'ecran « Fiches de prestations » affiche deja. Un chiffre de ce rapport
 * ne peut donc pas contredire la fiche.
 */

export interface FullReportNote {
  label: string;
  /** Code Shyfter (raccourci du congé). */
  code: string | null;
  /** Code du secrétariat social, quand le compte en a mappé un. */
  partnerCode: string | null;
}

export interface FullReportCode {
  /** Code de paie tel que la fiche l'envoie. */
  code: string;
  /** Raccourci lisible du catalogue (JP, VA...). */
  shortcode: string | null;
  label: string;
  /** D'ou vient la ligne : prestation, absence, ou produite par une regle RH. */
  origin: 'work' | 'absence' | 'interpreted';
  paid: boolean | null;
  total: number;
}

export interface FullReportDay {
  date: string;
  weekday: number;
  weekend: boolean;
  week: number;
  year: number;
  contract: number;
  hours: number;
  planned: number;
  clocked: number;
  holidays: number;
  holidaysWorked: number;
  paidAbsence: number;
  unpaidAbsence: number;
  /** Absences dont la categorie n'est pas classee : montrees a part, jamais rangees au hasard. */
  unclassifiedAbsence: number;
  /** Recuperation prise : une absence payee, que le compteur d'heures supp debite. */
  recup: number;
  /** Heures envoyees en paie ce jour-la, par code. */
  values: Record<string, number>;
  /** Codes que la fiche a marques ferie ce jour-la. */
  holidayCodes: string[];
  /** Heures du shift tel qu'il est pose (09:00 - 18:00). */
  shifts: string | null;
  /**
   * Les pointages tels que badges, coupes sur les pauses prises : IN 10:00, OUT
   * 15:00 avec une pause 12:00-12:30 donne deux segments. Vide sans pointage.
   */
  clockings: string[];
  /** Pause non payee des pointages, deja retiree des heures par la fiche. */
  clockedBreak: number;
  /** Pause payee, comprise dans les heures. */
  clockedPaidBreak: number;
  /** Amplitude reellement badgee, pauses comprises. */
  clockedGross: number;
  /** Nom de l'absence ou du ferie, avec son code Shyfter et son code secretariat social. */
  notes: FullReportNote[];
  empty: boolean;
  /** Shift planifie sans pointage sur une fiche validee au pointage. */
  missingClocking: boolean;
  worked: number;
}

export interface FullReportTotals {
  clockedBreak: number;
  clockedPaidBreak: number;
  clockedGross: number;
  contract: number;
  hours: number;
  planned: number;
  clocked: number;
  holidays: number;
  holidaysWorked: number;
  paidAbsence: number;
  unpaidAbsence: number;
  unclassifiedAbsence: number;
  recup: number;
  /** Jours distincts ou il s'est passe quelque chose, conge compris ; une demi-journee compte 1. */
  workedDays: number;
  paid: number;
  /**
   * La balance est celle du compteur d'heures supp des qu'il en existe un, pour ne
   * jamais contredire l'onglet Compteurs de la fiche : au mois, la ligne du mois du
   * compteur (total moins contrat du mois moins recuperation) ; a la semaine, le
   * compteur a la date `balanceDate`. Sinon la lecture de la fiche de prestations,
   * paye moins contrat moins recuperation.
   */
  balance: number;
  balanceSource: 'timesheet' | 'counter_month' | 'counter_week';
  balanceDate?: string;
  declared: number;
}

/** Ce que le compteur d'heures supp dit de la periode, null quand la personne n'en a pas. */
export interface FullReportCounter {
  /** Reglage de l'etablissement : une ligne de compteur par semaine ISO ou par mois civil. */
  calculation: 'week' | 'month';
  /**
   * Jours ou le contrat attend du travail, lundi comme depart, plafonne aux jours par
   * semaine du contrat. Null quand le compteur ne porte aucun contrat (plan_clock).
   */
  daysToWork: number | null;
  contract: number;
  balance: number;
  /** Le mois est encore ouvert : le compteur ne retient que la recuperation deja prise. */
  unfinished: boolean;
  /** Le compteur tel que la fiche l'affiche a cette date (fin du mois, ou derniere semaine terminee). */
  cumulative: { date: string; hours: number } | null;
}

export interface FullReportWeek {
  week: number;
  year: number;
  days: FullReportDay[];
  totals: FullReportTotals;
}

export interface FullReportAbsence {
  code: string;
  label: string;
  paid: boolean | null;
  /** Recuperation prise, deduite du compteur d'heures supp. */
  recup: boolean;
  hours: number;
}

export interface FullReportEmployee {
  recordId: number;
  name: string;
  codes: FullReportCode[];
  base: 'planned' | 'clocking';
  period: { start: string; end: string };
  validated: boolean;
  validatedBy: string | null;
  weeks: FullReportWeek[];
  totals: FullReportTotals;
  absences: FullReportAbsence[];
  counter: FullReportCounter | null;
}

export interface FullReportResponse {
  month: string;
  departmentId: number;
  /** Collaborateurs demandes mais introuvables : dits, jamais avales. */
  missing: number[];
  reports: FullReportEmployee[];
}

export interface FullReportQuery {
  month: string;
  recordIds: string[];
  viewMode?: 'planned' | 'clocking';
}

export const getFullReport = async ({ month, recordIds, viewMode }: FullReportQuery) => {
  const params = new URLSearchParams({ month, periodType: 'month' });

  recordIds.forEach((recordId) => params.append('recordIds[]', recordId));
  if (viewMode) params.append('viewMode', viewMode);

  const { response } = await apiV4<FullReportResponse>(`payroll/full-report?${params.toString()}`);

  return response;
};

/** Le rapport en PDF, tel qu'il s'affiche. Renvoie un blob a ouvrir. */
export const getFullReportPdf = async ({ month, recordIds, format }: FullReportQuery & { format?: string }) => {
  const params = new URLSearchParams({ month, periodType: 'month' });

  recordIds.forEach((recordId) => params.append('recordIds[]', recordId));
  if (format) params.append('format', format);

  const { response } = await apiV4<Blob>(`payroll/full-report/pdf?${params.toString()}`, { responseType: 'blob' });

  return response;
};

/** Le meme rapport en Excel, un onglet par personne. */
export const getFullReportExcel = async ({ month, recordIds, format }: FullReportQuery & { format?: string }) => {
  const params = new URLSearchParams({ month, periodType: 'month' });

  recordIds.forEach((recordId) => params.append('recordIds[]', recordId));
  if (format) params.append('format', format);

  const { response } = await apiV4<Blob>(`payroll/full-report/excel?${params.toString()}`, { responseType: 'blob' });

  return response;
};
