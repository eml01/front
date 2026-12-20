export type AbsenceStatDetail = {
  id: string;
  name: string;
  shortcode: string;
  value: number;
  unit: 'h' | 'd';
};

interface AbsenceStatDayOffType {
  dayoffType: string;
  value: number;
  base_value: number;
  display: boolean;
  custom: boolean;
  name?: string;
  unit?: 'h' | 'd';
}

export type AbsenceStats = {
  dayOffType: AbsenceStatDayOffType[];
  detail: AbsenceStatDetail[];
  unit: string;
  total: number;
  baseValueTotal: number;
  valueTotal: number;
};

export type IndicatorStats = {
  counterType: string;
  indicators: {
    title: string;
    value: string;
  }[];
  period: {
    start: string;
    end: string;
  };
};
