import api from '@/api';
import { client } from '@/ReactQueryProvider';
import { useMutation, useQuery } from '@tanstack/react-query';

// Served by the V4 API (app/Shyfter/Zenchef); departmentId + Authorization are injected by the api client.

export interface ReservationImportLog {
  id: number;
  provider: string;
  /** scheduled, install, manual, history */
  trigger: string;
  period_from: string;
  period_to: string;
  /** running, success, failed */
  status: string;
  days: number;
  bookings: number;
  covers: number;
  error: string | null;
  started_at: string | null;
  finished_at: string | null;
}

export interface CoversForecastResult {
  possible: boolean;
  /** When not possible: past_period or not_enough_history */
  reason?: 'past_period' | 'not_enough_history';
  /** Forecast method of the covers settings (Paramètres réservations) */
  method?: 'TMA28' | 'WMA' | 'HOLTWINTERS';
  weeks_available: number;
  weeks_required: number;
  weeks_used?: number;
  from?: string;
  to?: string;
  days?: number;
}

export const getReservationImports = async (): Promise<ReservationImportLog[]> => {
  const { response } = await api<{ logs: ReservationImportLog[] }>('integrations/zenchef/reservation-imports');
  return response.logs;
};

/** Rejects with `error.status === 422` and the result as `error.response` when the history is too short. */
export const generateCoversForecast = async (period: {
  startDate: string;
  endDate: string;
}): Promise<CoversForecastResult> => {
  const { response } = await api<CoversForecastResult>('integrations/zenchef/covers-forecast', {
    method: 'POST',
    body: JSON.stringify(period),
  });
  return response;
};

/** Re-run the reservation-tool import on its default window (yesterday to +14 days). */
export const rerunReservationImport = async (): Promise<void> => {
  await api('integrations/zenchef/import-reservations', { method: 'POST' });
};

export const useReservationImports = () => {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['reservation-imports'],
    queryFn: getReservationImports,
  });

  return { logs: data ?? [], loading: isLoading, refreshing: isFetching, refresh: refetch };
};

export const useGenerateCoversForecast = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['generate-covers-forecast'],
    mutationFn: generateCoversForecast,
    onSuccess: () => client.invalidateQueries({ queryKey: ['get-daily-turnover'] }),
  });

  return { generateForecast: mutate, isGenerating: isLoading };
};

export const useRerunReservationImport = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['rerun-reservation-import'],
    mutationFn: rerunReservationImport,
    onSettled: () => {
      client.invalidateQueries({ queryKey: ['reservation-imports'] });
      client.invalidateQueries({ queryKey: ['get-daily-turnover'] });
    },
  });

  return { rerunImport: mutate, isRerunning: isLoading };
};
