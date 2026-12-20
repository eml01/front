/**
 * Donnees des ecrans de preparation de la paie.
 *
 * Ce sont les donnees du design "Preparation de la paie" (BK Auderghem,
 * juin 2026, eBlox — SD Worx) : coherentes entre elles d'un ecran a l'autre.
 * Elles ne viennent pas encore de l'API — le branchement se fera ensuite.
 */

export const PAYROLL_CONTEXT = {
  venue: 'BK Auderghem',
  month: 'juin 2026',
  previousMonth: 'mai 2026',
  headcount: 47,
  lastClosing: '31/05/2026',
  partner: 'eBlox — SD Worx',
  dossier: '4023059',
  contractPerDay: 7.6,
  contractPerMonth: 167.2,
};

/* ------------------------------------------------------------------ cloture */

export interface PayrollBlocker {
  count: number;
  title: string;
  detail: string;
  action: string;
  /** Cible dans l'app : garde le parcours de correction a un clic. */
  to?: string;
}

export const PAYROLL_BLOCKERS: PayrollBlocker[] = [
  {
    count: 7,
    title: 'codes secrétariat non mappés',
    detail: 'Prestations sans code eBlox : elles seraient absentes du fichier transmis.',
    action: 'Mapper les codes',
  },
  {
    count: 3,
    title: 'pointages sans contrat actif',
    detail: 'Sanae El Harraoui, Vehbi Sakiri · pointages hors période contractuelle.',
    action: 'Corriger les contrats',
  },
  {
    count: 9,
    title: 'fiches de prestations non validées',
    detail: 'Non validées = non transmises. À valider dans Fiches de prestations.',
    action: 'Valider les fiches',
    to: '/app/payroll/period-summary',
  },
  {
    count: 1,
    title: 'semaine non verrouillée',
    detail: 'Semaine 27 (29 juin → 5 juillet) à cheval sur juillet, planning encore ouvert.',
    action: 'Verrouiller la semaine',
    to: '/app/payroll/locking',
  },
];

export const PAYROLL_WARNINGS: PayrollBlocker[] = [
  {
    count: 17,
    title: 'anomalies de pointage non traitées',
    detail: 'Pointages manquants ou hors plage. Les heures planifiées seront transmises telles quelles.',
    action: 'Traiter les anomalies',
  },
];

export interface ClosingStep {
  label: string;
  detail: string;
  remaining: string;
  state: 'blocking' | 'optional' | 'pending';
}

export const CLOSING_STEPS: ClosingStep[] = [
  {
    label: '1. Verrouiller la période',
    detail: 'Semaines 23 à 26 verrouillées · semaine 27 encore ouverte',
    remaining: '1 restant',
    state: 'blocking',
  },
  {
    label: '2. Traiter les anomalies de pointage',
    detail: '17 anomalies non traitées — sans effet sur la clôture',
    remaining: 'facultatif',
    state: 'optional',
  },
  {
    label: '3. Corriger les contrats',
    detail: '3 pointages sans contrat actif à cette date',
    remaining: '3 restants',
    state: 'blocking',
  },
  {
    label: '4. Mapper les codes secrétariat',
    detail: '7 prestations sans code eBlox',
    remaining: '7 restants',
    state: 'blocking',
  },
  {
    label: '5. Valider les fiches de prestations',
    detail: '38 des 47 fiches validées',
    remaining: '9 restantes',
    state: 'blocking',
  },
  {
    label: '6. Transmettre au secrétariat social',
    detail: 'Disponible une fois la clôture effectuée',
    remaining: 'en attente',
    state: 'pending',
  },
];

export interface VenueProgress {
  name: string;
  validated: number;
  total: number;
  state: 'ready' | 'blocked' | 'attention';
}

export const VENUE_PROGRESS: VenueProgress[] = [
  { name: 'BK Auderghem', validated: 38, total: 47, state: 'blocked' },
  { name: 'BK Hognoul', validated: 31, total: 31, state: 'ready' },
  { name: 'BK Leuven', validated: 19, total: 24, state: 'attention' },
];

export const CLOSING_TRIGGERS = [
  'Le mois passe en lecture seule pour les managers.',
  "Les compteurs d'heures sont figés et reportés sur juillet.",
  "L'export vers eBlox — SD Worx devient disponible.",
];

export const CLOSED_PERIOD = {
  month: 'mai 2026',
  closedAt: '02/06/2026 à 18:42',
  closedBy: 'Alexandre Ottoy',
  exports: 2,
  metrics: [
    { label: 'Fiches transmises', value: '47 / 47' },
    { label: 'Heures déclarées', value: '7 289,40' },
    { label: 'Heures supp. reportées', value: '+112,60' },
    { label: 'Anomalies restantes', value: '0' },
  ],
};

/* -------------------------------------------------------- resume de periode */

export type SheetState = 'validated' | 'pending' | 'to-check' | 'blocked';

export interface PeriodSheet {
  id: string;
  name: string;
  role: string;
  color: string;
  planned: number;
  clocked: number;
  absences: number;
  codes: string[];
  state: SheetState;
  /** Preselectionnee dans le design : la validation en masse est l'usage normal. */
  selected?: boolean;
}

export const PERIOD_SHEETS: PeriodSheet[] = [
  {
    id: '302485',
    name: 'Abdelouahed Akatouf',
    role: 'Manager',
    color: 'var(--status-pink)',
    planned: 160,
    clocked: 112,
    absences: 53.2,
    codes: ['1010', '1420'],
    state: 'validated',
    selected: true,
  },
  {
    id: '302486',
    name: 'Valérie Frenay',
    role: 'Assistant Manager',
    color: 'var(--status-orange)',
    planned: 160,
    clocked: 160.6,
    absences: 15.2,
    codes: ['1010', '1550'],
    state: 'to-check',
    selected: true,
  },
  {
    id: '302487',
    name: 'Patrick Mukenge Tshimanga',
    role: 'Shiftleader',
    color: 'var(--status-blue)',
    planned: 138.5,
    clocked: 136,
    absences: 38,
    codes: ['1010'],
    state: 'pending',
    selected: true,
  },
  {
    id: '302488',
    name: 'Gaetan Cantillon',
    role: 'Manager',
    color: 'var(--status-grey)',
    planned: 168,
    clocked: 160,
    absences: 7.6,
    codes: ['1010'],
    state: 'validated',
  },
  {
    id: '302489',
    name: 'Martine Ruwet',
    role: 'Manager',
    color: 'var(--status-pink)',
    planned: 127.1,
    clocked: 133.8,
    absences: 38,
    codes: ['1010', '1551'],
    state: 'pending',
    selected: true,
  },
  {
    id: '302490',
    name: 'Jordy Piccin',
    role: 'Shiftleader',
    color: 'var(--status-purple)',
    planned: 80,
    clocked: 87.07,
    absences: 91.6,
    codes: ['1010', 'T010'],
    state: 'to-check',
    selected: true,
  },
  {
    id: '302491',
    name: 'Nadir Oulmou',
    role: 'Shiftleader',
    color: 'var(--shy-green-dark)',
    planned: 152.5,
    clocked: 152.35,
    absences: 22.8,
    codes: ['1010'],
    state: 'validated',
  },
  {
    id: '302492',
    name: 'Marharyta Hryshko',
    role: 'Assistant Manager',
    color: 'var(--status-pink)',
    planned: 148,
    clocked: 147.2,
    absences: 19,
    codes: ['1010'],
    state: 'pending',
    selected: true,
  },
  {
    id: '302493',
    name: 'Sanae El Harraoui',
    role: 'Crew',
    color: 'var(--status-red)',
    planned: 64,
    clocked: 61.5,
    absences: 0,
    codes: [],
    state: 'blocked',
  },
  {
    id: '302494',
    name: 'Vehbi Sakiri',
    role: 'Crew',
    color: 'var(--status-red)',
    planned: 48,
    clocked: 52.25,
    absences: 0,
    codes: [],
    state: 'blocked',
  },
];

/** Totaux du mois complet (47 fiches), pas seulement des lignes affichees. */
export const PERIOD_TOTALS = { validated: 38, pending: 9, toCheck: 2, blocked: 2 };

/* ---------------------------------------------------------- balance d'heures */

export interface BalancePreviewRow {
  initials: string;
  name: string;
  role: string;
  color: string;
  counter: number;
  endDate: string;
  remaining: string;
  weeklyDelta: number;
  /** Solde trop bas : la ligne doit se voir immediatement. */
  alert?: boolean;
}

export const BALANCE_PREVIEW: BalancePreviewRow[] = [
  {
    initials: 'VF',
    name: 'Valérie Frenay',
    role: 'Assistant Manager',
    color: 'var(--status-orange)',
    counter: 17.68,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: -0.75,
  },
  {
    initials: 'PM',
    name: 'Patrick Mukenge Tshimanga',
    role: 'Shiftleader',
    color: 'var(--status-blue)',
    counter: -0.4,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: 0.02,
  },
  {
    initials: 'MR',
    name: 'Martine Ruwet',
    role: 'Manager',
    color: 'var(--status-pink)',
    counter: 8.53,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: -0.36,
  },
  {
    initials: 'GC',
    name: 'Gaëtan Cantillon',
    role: 'Manager',
    color: 'var(--status-grey)',
    counter: 8,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: -0.34,
  },
  {
    initials: 'JP',
    name: 'Jordy Piccin',
    role: 'Shiftleader',
    color: 'var(--status-purple)',
    counter: 10,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: -0.42,
  },
  {
    initials: 'NO',
    name: 'Nadir Oulmou',
    role: 'Shiftleader',
    color: 'var(--shy-green-dark)',
    counter: 7.63,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: -0.32,
  },
  {
    initials: 'AL',
    name: 'Anaïs Leron',
    role: 'Shiftleader',
    color: 'var(--status-blue)',
    counter: 6.55,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: -0.28,
  },
  {
    initials: 'MA',
    name: 'Maria Aba',
    role: 'Shiftleader',
    color: 'var(--status-purple)',
    counter: 12.68,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: -0.54,
  },
  {
    initials: 'MH',
    name: 'Marharyta Hryshko',
    role: 'Assistant Manager',
    color: 'var(--status-pink)',
    counter: 3.95,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: -0.17,
  },
  {
    initials: 'IQ',
    name: 'Intérim Q774-02',
    role: 'School CAT I',
    color: 'var(--status-grey)',
    counter: 7.7,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: -0.33,
  },
  {
    initials: 'IQ',
    name: 'Intérim Q774-06',
    role: 'School CAT I',
    color: 'var(--status-red)',
    counter: -33.18,
    endDate: '31/12/2026',
    remaining: '23 semaines et 4 jours',
    weeklyDelta: 1.41,
    alert: true,
  },
];

export interface BalanceDetailRow {
  initials: string;
  name: string;
  color: string;
  clocked: number;
  planned: number;
  absences: number;
  holidays: number;
  holidaysWorked: number;
  contract: number;
  recovered: number;
  overtime: number;
  previousClosing: number;
}

export const BALANCE_DETAILS: BalanceDetailRow[] = [
  {
    initials: 'VF',
    name: 'Valérie Frenay',
    color: 'var(--status-orange)',
    clocked: 160.6,
    planned: 160,
    absences: 15.2,
    holidays: 0,
    holidaysWorked: 0,
    contract: 167.2,
    recovered: 0,
    overtime: 1,
    previousClosing: 1,
  },
  {
    initials: 'PM',
    name: 'Patrick Mukenge Tshimanga',
    color: 'var(--status-blue)',
    clocked: 136,
    planned: 138.5,
    absences: 38,
    holidays: 0,
    holidaysWorked: 0,
    contract: 167.2,
    recovered: 0,
    overtime: 6.8,
    previousClosing: 6.8,
  },
  {
    initials: 'MR',
    name: 'Martine Ruwet',
    color: 'var(--status-pink)',
    clocked: 133.8,
    planned: 127.1,
    absences: 38,
    holidays: 0,
    holidaysWorked: 0,
    contract: 167.2,
    recovered: 0,
    overtime: 4.6,
    previousClosing: 4.6,
  },
  {
    initials: 'GC',
    name: 'Gaëtan Cantillon',
    color: 'var(--status-grey)',
    clocked: 168,
    planned: 168,
    absences: 7.6,
    holidays: 0,
    holidaysWorked: 0,
    contract: 167.2,
    recovered: 0,
    overtime: 0,
    previousClosing: 0,
  },
  {
    initials: 'JP',
    name: 'Jordy Piccin',
    color: 'var(--status-purple)',
    clocked: 87.07,
    planned: 80,
    absences: 91.6,
    holidays: 0,
    holidaysWorked: 0,
    contract: 167.2,
    recovered: 0,
    overtime: 11.47,
    previousClosing: 11.47,
  },
  {
    initials: 'NO',
    name: 'Nadir Oulmou',
    color: 'var(--shy-green-dark)',
    clocked: 152.35,
    planned: 152.5,
    absences: 22.8,
    holidays: 0,
    holidaysWorked: 0,
    contract: 167.2,
    recovered: 0,
    overtime: 0.35,
    previousClosing: 0.35,
  },
];

/* --------------------------------------------------------------- verrouillage */

export type LockState = 'locked' | 'partial' | 'open';

export interface MonthLock {
  label: string;
  planning: boolean;
  clocking: boolean;
  state: LockState;
}

export interface WeekLock {
  number: number;
  range: string;
  planning: boolean;
  clocking: boolean;
  /** Semaine a cheval sur deux mois : source d'erreur classique, on le dit. */
  straddles?: string;
}

/** juin 2026 commence un lundi : 30 jours, les deux derniers encore ouverts. */
export const DAY_LOCKS: { day: number; planning: boolean; clocking: boolean }[] = Array.from(
  { length: 30 },
  (_, index) => ({ day: index + 1, planning: index < 28, clocking: index < 28 }),
);

/* ------------------------------------------------------------ rapport complet */

export interface ReportDay {
  weekday: string;
  date: string;
  note?: string;
  tone?: 'warning' | 'danger' | 'rest';
  contract?: number;
  hours?: number;
  day?: number;
  evening?: number;
  night?: number;
  holidays?: number;
  paidAbsence?: number;
  unpaidAbsence?: number;
  meal?: boolean;
  clockings?: string;
  planned?: number;
}

export interface ReportWeek {
  number: number;
  days: ReportDay[];
  totals: {
    contract: number;
    hours: number;
    day: number;
    evening?: number;
    night?: number;
    holidays?: number;
    paidAbsence?: number;
    unpaidAbsence?: number;
    meals: number;
    clockings: number;
    planned: number;
  };
}

const workedDay = (weekday: string, date: string, overrides: Partial<ReportDay> = {}): ReportDay => ({
  weekday,
  date,
  contract: 7.6,
  hours: 8,
  day: 8,
  meal: true,
  clockings: '09:00 – 17:00',
  planned: 8,
  ...overrides,
});

export const REPORT_WEEKS: ReportWeek[] = [
  {
    number: 23,
    days: [
      workedDay('lundi', '01/06/2026'),
      {
        weekday: 'mardi',
        date: '02/06/2026',
        note: 'Récupération heures complémentaires',
        tone: 'warning',
        contract: 7.6,
        paidAbsence: 7.6,
      },
      workedDay('mercredi', '03/06/2026'),
      workedDay('jeudi', '04/06/2026'),
      workedDay('vendredi', '05/06/2026'),
      { weekday: 'samedi', date: '06/06/2026', note: 'Repos', tone: 'rest' },
      { weekday: 'dimanche', date: '07/06/2026', note: 'Repos', tone: 'rest' },
    ],
    totals: { contract: 38, hours: 32, day: 32, paidAbsence: 7.6, meals: 4, clockings: 32, planned: 32 },
  },
  {
    number: 24,
    days: [
      workedDay('lundi', '08/06/2026'),
      workedDay('mardi', '09/06/2026', { planned: undefined }),
      {
        weekday: 'mercredi',
        date: '10/06/2026',
        note: 'Pointage manquant',
        tone: 'danger',
        contract: 7.6,
        planned: 8,
      },
      workedDay('jeudi', '11/06/2026'),
      workedDay('vendredi', '12/06/2026'),
    ],
    totals: { contract: 38, hours: 32, day: 32, paidAbsence: 7.6, meals: 4, clockings: 32, planned: 40 },
  },
];

export const REPORT_EMPLOYEE = {
  initials: 'AA',
  name: 'Abdelouahed Akatouf',
  color: 'var(--status-pink)',
  meta: 'Manager · NSS 0034515 · Contrat 167,20 h/mois',
  month: 'juin 2026',
  block: 'Bloc 6 / 7 · janv. → juil. 2026',
  venue: 'BK Auderghem',
};

export const REPORT_TOTALS: { label: string; value: string; tone?: 'danger' }[][] = [
  [
    { label: 'Total presté', value: '112,00' },
    { label: 'Total déclaré', value: '165,20' },
    { label: 'Contrat', value: '167,20' },
    { label: 'Balance', value: '-17,20', tone: 'danger' },
  ],
  [
    { label: 'Heures jours fériés prestées', value: '0,00' },
    { label: 'Absences payées', value: '53,20' },
    { label: 'Absences non payées', value: '0,00' },
    { label: 'Total payé', value: '165,20' },
  ],
  [
    { label: 'Heures de jour', value: '112,00' },
    { label: 'Heures de soir', value: '0,00' },
    { label: 'Heures de nuit', value: '0,00' },
    { label: 'Heures du dimanche', value: '16,00' },
  ],
  [
    { label: 'Coût total (€)', value: '0,00' },
    { label: 'Repas', value: '14' },
    { label: 'Horaires coupés', value: '0' },
    { label: 'Heures supp. cumulées', value: '-18,00', tone: 'danger' },
  ],
];

export const REPORT_ABSENCES = [
  { label: 'Congé employé', value: '38,00' },
  { label: 'Récupération heures complémentaires', value: '15,20' },
];

/* --------------------------------------------------------------------- export */

export interface ExportPopulation {
  id: string;
  label: string;
  detail: string;
  blocked?: boolean;
}

export const EXPORT_POPULATIONS: ExportPopulation[] = [
  { id: 'employees', label: 'Employés', detail: '31 collaborateurs · fiches validées' },
  {
    id: 'workers',
    label: 'Ouvriers, étudiants et flexi-jobs',
    detail: '16 collaborateurs · 9 fiches encore non validées',
    blocked: true,
  },
];

export const EXPORT_FILES = [
  { label: 'Prestations quotidiennes', codes: '1010 · 1420 · T010', lines: '1 284 lignes' },
  { label: "Compteurs d'heures", codes: '1010 · 1011 · 1012 · 1013 · 1550 · 1551', lines: '47 lignes' },
  { label: 'Montants et primes', codes: '4010 · 4013 · 4014 · 4015 · 4016 · 4021 · 4022', lines: '112 lignes' },
];

export type ExportState = 'sent' | 'rejected' | 'pending';

export interface ExportHistoryRow {
  period: string;
  destination: string;
  population: string;
  lines: string;
  state: ExportState;
  action: string;
  /** Absent tant que l'export n'est pas parti (etat en attente). */
  transmittedAt?: string;
  rejection?: { reason: string; action: string };
}

export const EXPORT_HISTORY: ExportHistoryRow[] = [
  {
    period: 'mai 2026',
    destination: 'eBlox — SD Worx · 4023059',
    population: 'Employés',
    lines: '1 176',
    state: 'sent',
    action: 'Télécharger',
    transmittedAt: '02/06/2026 à 18:42',
  },
  {
    period: 'mai 2026',
    destination: 'eBlox — SD Worx · 4023059',
    population: 'Ouvriers, étudiants, flexi',
    lines: '842',
    state: 'sent',
    action: 'Télécharger',
    transmittedAt: '02/06/2026 à 18:45',
  },
  {
    period: 'avril 2026',
    destination: 'eBlox — SD Worx · 4023059',
    population: 'Employés',
    lines: '1 154',
    state: 'rejected',
    action: 'Rejouer',
    transmittedAt: '04/05/2026 à 09:12',
    rejection: {
      reason:
        'code 1420 inconnu pour le dossier 4023059 — 14 lignes concernées. Corrigez le mapping puis rejouez l’export.',
      action: 'Corriger le mapping',
    },
  },
  {
    period: 'avril 2026',
    destination: 'eBlox — SD Worx · 4023059',
    population: 'Ouvriers, étudiants, flexi',
    lines: '—',
    state: 'pending',
    action: 'Suivre',
  },
];

export const EXPORT_IN_PROGRESS = {
  label: 'Ouvriers, étudiants et flexi-jobs · mai 2026',
  detail: 'Compilation des prestations · 842 lignes sur 1 130',
  progress: 74,
};

export const EXPORT_REMINDERS = [
  'Seules les fiches validées sont transmises.',
  'Un export rejeté peut être rejoué après correction.',
  'Les codes de prestation se configurent dans les Paramètres.',
];
