export type ContractRenewalComponent = {
  id: string;
  user: {
    name: string;
    id: string;
  };
  startDate: string;
  endDate: string;
};

export type ShiftsVerificationComponent = {
  id: string;
  date: string;
  result: {
    hours: number;
    status: string;
  };
};

export type OpenAbsencesRequestComponent = {
  id: string;
  date: string;
  absenceType: string;
  user: {
    id: string;
    name: string | null;
  };
};

export type ShiftsWithoutDimonaComponent = {
  id: string;
  date: string;
  user: {
    id: string;
    name: string | null;
  };
};

export type OpenShiftSwapComponent = {
  id: string;
  startDate: string;
  endDate: string;
  user: {
    id: string;
    name: string | null;
  };
};

export type ScheduledShiftsComponent = {
  id: string;
  date: string;
  user: {
    id: string;
    name: string | null;
  };
  section?: {
    name?: string;
    color?: string;
  };
};

export type UpcomingBirthdaysComponent = {
  id: string;
  date: string;
  birthdayAge: number | null;
  user: {
    id: string;
    name: string | null;
    avatarUrl: string | null;
    initials: string | null;
  };
};

export type UpcomingFreeShiftsComponent = {
  id: string;
  date: string;
  section?: {
    name?: string;
    color?: string;
  };
};

export type ClockingsComponent = {
  id: string;
  startStatus: string;
  endStatus: string;
  time: {
    startDate: string;
    endDate: string;
  };
  user: {
    id: string;
    name: string | null;
  };
};

export type UnsignedDocumentsContractsComponent = {
  id: string;
  title: string;
  type: string;
  sentAt: string;
  user: {
    id: string;
    name: string | null;
  };
};

export type DimonasWithoutShiftsComponent = {
  id: string;
  startDate: string;
  endDate: string;
  workerType: string | null;
  user: {
    id: string;
    name: string | null;
  };
};

export type UpcomingAbsencesComponent = {
  id: string;
  startDate: string;
  date: string;
  hours: string;
  user: {
    id: string;
    name: string | null;
  };
};
