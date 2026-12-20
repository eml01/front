export type V4NumberOfPlannedShiftsResponse = {
  totalPlannedShifts: number;
};

export type V4NumberOfHoursWorkedResponse = {
  totalHoursWorked: number;
};

export type V4AbsencePercentageResponse = {
  totalPlannedShifts: string;
  totalPlannedAbsences: string;
  absencePercentage: number;
};

export type V4NumberOfFreeShiftsResponse = {
  totalFreeShifts: number;
};

export type V4TotalTurnoverResponse = {
  total: number;
  totalProvisionalIncluded: number;
};

// Covers per day (honoured, else forecast) of the last 30 finished days and of the 30 days before;
// `forecast`: no honoured covers that day, the value is its forecast
export type V4CoversTrendDay = { date: string; covers: number; forecast: boolean };

export type V4CoversTrendResponse = {
  departmentId: string;
  current: V4CoversTrendDay[];
  previous: V4CoversTrendDay[];
};

export type V4TotalCostResponse = {
  totalCost: number;
};

export type V4ProductivityResponse = {
  productivity: number;
  forecastedProductivity: number;
  productivityCalculationType: string;
};

export type V4UserCategoriesCostResponse = {
  id: string;
  name: string;
  costBrutto: number;
  costEmployer: number;
}[];

export type V4SectionsCostResponse = {
  id: string;
  departmentId: string;
  name: string;
  costBrutto: number;
  costEmployer: number;
}[];

export type V4PlannedHoursVsRealHoursResponse = {
  date: string;
  departmentId: string;
  plannedHours: number | null;
  realHours: number | null;
  type: string;
}[];

export type V4NumberOfAbsencesPerDayResponse = {
  date: string;
  absencesCount: number;
}[];

export type V4ContractsUpForRenewalResponse = {
  departmentId: string;
  contract: {
    id: string;
    startDate: string;
    endDate: string;
  };
  employee: {
    id: string;
    fullName: string;
  };
}[];

export type V4ShiftsVerificationResponse = {
  date: string;
  departmentId: string;
  plannedHours: number;
  targetHours: number;
  type: string;
}[];

export type V4GeoClockingsResponse = {
  id: string;
  startDate: string;
  endDate: string;
  employee: {
    id: string;
    fullName: string | null;
  };
  location: {
    lat: number;
    lng: number;
  };
}[];

export type V4SicknessPerUserCategoryResponse = {
  categoryId: string;
  categoryName: string;
  totalNumberOfHours: number;
}[];

export type V4SicknessPercentagePerMonthResponse = {
  month: number;
  year: number;
  percentagePeopleSick: number;
  totalPlannedUsers: number;
}[];

export type V4OpenAbsencesRequestResponse = {
  id: string;
  startDate: string;
  endDate: string;
  isFullday: boolean;
  employee: {
    id: string;
    fullName: string | null;
  };
  absenceType: {
    id: string;
    name: string;
  };
}[];

export type V4DimonasWithoutShiftsResponse = {
  id: string;
  startDate: string;
  endDate: string;
  workerType: string | null;
  employee: {
    id: string;
    fullName: string | null;
  };
}[];

export type V4ShiftsWithoutDimonaResponse = {
  id: string;
  startDate: string;
  endDate: string;
  employee: {
    id: string;
    fullName: string | null;
    defaultDimonaType: string | null;
  };
}[];

export type V4OpenShiftSwapRequestsResponse = {
  id: string;
  startDate: string;
  endDate: string;
  requestsSentCount: number;
  requestsDeniedCount: number;
  employee: {
    id: string;
    fullName: string | null;
    category: string | null;
  };
}[];

export type V4ScheduledTodayResponse = {
  id: string;
  startDate: string;
  endDate: string;
  employee: {
    id: string;
    fullName: string | null;
  };
  section?: {
    id?: string;
    name?: string;
    color?: string;
  };
}[];

export type V4ScheduledTomorrowResponse = {
  id: string;
  startDate: string;
  endDate: string;
  employee: {
    id: string;
    fullName: string | null;
  };
  section?: {
    id?: string;
    name?: string;
    color?: string;
  };
}[];

export type V4UpcomingBirthdaysResponse = {
  employee: {
    id: string;
    birthday: string;
    birthdayAge: number | null;
    fullName: string | null;
    avatarUrl: string | null;
    initials: string | null;
  };
}[];

export type V4UpcomingFreeShiftsResponse = {
  startDate: string;
  endDate: string;
  count: number;
  section?: {
    id?: string;
    name?: string;
    color?: string;
  };
}[];

export type V4ClockingsTodayResponse = {
  id: string;
  startDate: string;
  startStatus: string;
  endDate: string;
  endStatus: string;
  employee: {
    id: string;
    fullName: string | null;
  };
}[];

export type V4ClockingsYesterdayResponse = {
  id: string;
  startDate: string;
  startStatus: string;
  endDate: string;
  endStatus: string;
  employee: {
    id: string;
    fullName: string | null;
  };
}[];

export type V4UnsignedDocumentsContractsResponse = {
  id: string;
  title: string;
  type: string;
  sentAt: string;
  remindedAt: string | null;
  employee: {
    id: string;
    fullName: string | null;
  };
}[];

export type V4TurnoverResponse = {
  departmentId: string;
  sectionId: string;
  current: {
    real: {
      fulldate: string;
      real: number;
    }[];
    provisional: {
      fulldate: string;
      provisional: number;
    }[];
  };
  previous: {
    real: {
      fulldate: string;
      real: number;
    }[];
    provisional: {
      fulldate: string;
      provisional: number;
    }[];
  };
};

type WeatherForecastDayResponse = {
  date: string;
  minimumTemperature: number;
  maximumTemperature: number;
  main: string;
  description: string;
  icon: string;
};

export type V4WeatherForecastResponse = {
  dayAfterTomorrow: WeatherForecastDayResponse;
  inTwoDays: WeatherForecastDayResponse;
  today: WeatherForecastDayResponse;
  tomorrow: WeatherForecastDayResponse;
};

export type V4UpcomingAbsencesResponse = {
  id: string;
  startDate: string;
  endDate: string;
  isFullday: boolean;
  employee: {
    id: string;
    fullName: string;
  };
  absenceType: {
    id: string;
    name: string;
  };
}[];

export type V4WidgetDataResponse =
  | V4NumberOfPlannedShiftsResponse
  | V4NumberOfHoursWorkedResponse
  | V4TotalTurnoverResponse
  | V4TotalCostResponse
  | V4ProductivityResponse
  | V4AbsencePercentageResponse
  | V4UserCategoriesCostResponse
  | V4SectionsCostResponse
  | V4PlannedHoursVsRealHoursResponse
  | V4NumberOfAbsencesPerDayResponse
  | V4ContractsUpForRenewalResponse
  | V4ShiftsVerificationResponse
  | V4GeoClockingsResponse
  | V4SicknessPerUserCategoryResponse
  | V4SicknessPercentagePerMonthResponse
  | V4OpenAbsencesRequestResponse
  | V4DimonasWithoutShiftsResponse
  | V4ShiftsWithoutDimonaResponse
  | V4OpenShiftSwapRequestsResponse
  | V4ScheduledTodayResponse
  | V4ScheduledTomorrowResponse
  | V4UpcomingBirthdaysResponse
  | V4UpcomingFreeShiftsResponse
  | V4ClockingsTodayResponse
  | V4ClockingsYesterdayResponse
  | V4UnsignedDocumentsContractsResponse
  | V4TurnoverResponse
  | V4NumberOfFreeShiftsResponse
  | V4WeatherForecastResponse
  | V4UpcomingAbsencesResponse;

export type Layout = {
  x: number;
  y: number;
  w: number;
  h: number;
  minH?: number;
  minW?: number;
};

export type Layouts = {
  lg: Layout;
  md: Layout;
  s: Layout;
};

export type V4WidgetResponse = {
  id: string;
  name: string;
  slug: string;
  configuration: {
    color: string;
    isVisible: boolean;
    settings: Layouts;
  };
};

export type V4DailyTurnoversResponse = {
  sectionId: string;
  sectionName: string;
  insights: { [$key: string]: { value: number; provisional: number } };
}[];

export type V4WidgetUpdatePayload = {
  isVisible: boolean;
};

export type V4WidgetSPositionUpdatePayload = {
  widgets: {
    id: string;
    settings: Layouts;
  }[];
};

export type V4WidgetsColorUpdatePayload = {
  hexColor: string;
};

export type V4DailyTurnoversUpdatePayload = {
  date: string; // 'YYYY-MM-DD'
  turnover: {
    sectionId?: string;
    provisional?: number;
    real?: number;
  }[];
};
