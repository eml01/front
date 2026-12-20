export type V4DailyTurnoverResponse = {
  lastYear: {
    [key: string]: {
      value: number;
      aiPrediction: boolean;
    };
  };
  provisional: {
    [key: string]: {
      value: number;
      aiPrediction: boolean;
    };
  };
  real: {
    [key: string]: {
      value: number;
      aiPrediction: boolean;
      /** What happened that day, when the source of the figure recorded it (Talan financial report). */
      description?: string | null;
    };
  };
};

export type UpdateDailyTurnoverPayload = {
  provisional: {
    [key: string]: number;
  };
  real: {
    [key: string]: number;
  };
};

export type CopyDailyTurnoverPayload = {
  startDate: string;
  endDate: string;
  copyType: 'day-to-day' | 'by-week-day';
};
