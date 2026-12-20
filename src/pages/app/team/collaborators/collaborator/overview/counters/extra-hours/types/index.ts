export type CounterDay = {
  date: string;
  plannedHours: number;
  clockedHours: number;
  contractHours: number;
  difference: number;
  counterType: string;
  description: string;
  recup: boolean;
  regime: string | null;
  isAbsence: boolean;
};

export type CounterWeek = {
  /**
   * En mode mois (reglage de l'etablissement), la ligne est un mois civil : `week` porte
   * alors la semaine ISO du dernier jour du mois, ce qui garde les ajustements et la
   * colonne Tellers indexes sur (annee, semaine) ; `start` et `end` donnent le mois.
   */
  week: number;
  year: number;
  period?: 'week' | 'month';
  month?: number | null;
  start: string;
  end: string;
  plannedHours: number;
  clockedHours: number;
  contractHours: number;
  difference: number;
  total: number;
  balancePlannedHours: number;
  balanceClockedHours: number;
  contractSource: string;
  days: CounterDay[];
  recup: boolean;
  absenceHours: number;
  workedHours: number;
  recupHours: number;
  contractDifferenceHours: number;
  displayClocking: boolean;
  adjust: {
    id: number;
    value: number;
    notes: string;
  } | null;
};

export type V4UserCounters = {
  recordId: number;
  departmentId: number;
  viewMode: number;
  planning: boolean;
  clocking: boolean;
  displayContract: boolean;
  contractSources: string[];
  regime: string;
  weeks: CounterWeek[];
  recuperationPlannedMinutesCurrentYear: number;
};

export type UpdateCounterPayload = {
  adjust: number;
  comment: string;
  period: number;
};

export type DeleteCounterPayload = {
  userId: string;
  counterId: number;
};
