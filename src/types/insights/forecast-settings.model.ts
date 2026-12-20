export type ForecastMethod = 'TMA28' | 'WMA' | 'HOLTWINTERS';

export interface ForecastSettings {
  department_id: number;
  method: ForecastMethod;
  holidays_impact: number;
  school_holidays_impact: number;
  school_holiday_region: string | null;
  weather_enabled: boolean;
  weather_high_temp_impact: number;
  weather_low_temp_impact: number;
  weather_heavy_rain_impact: number;
  trend_correction: number;
  updated_at?: string;
}

export interface UpdateForecastSettingsPayload {
  method: ForecastMethod;
  holidays_impact: number;
  school_holidays_impact: number;
  school_holiday_region: string | null;
  weather_enabled: boolean;
  weather_high_temp_impact: number;
  weather_low_temp_impact: number;
  weather_heavy_rain_impact: number;
  trend_correction: number;
}

