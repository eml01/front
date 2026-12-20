import apiV3 from '@/api/v3';
import { client } from '@/ReactQueryProvider';
import { useMutation, useQuery } from '@tanstack/react-query';

export type InsightUnit = 'ca' | 'table_reservations' | 'number_of_events';

/** Which series the department is fed with, and the units it uses for productivity and staffing. */
export interface InsightSources {
  /** Turnover: manual recording on, an integration importing turnover, or recent turnover data */
  turnover: boolean;
  /** Reservations: Zenchef installed, or covers used / recently entered */
  reservations: boolean;
  events: boolean;
  zenchef: boolean;
  /** Reservation tool feeding the covers ('zenchef'), null when entered by hand */
  reservations_provider: string | null;
  productivity_insight_type: InsightUnit;
  staffing_insight_type: InsightUnit;
}

// departmentId + Authorization are injected by the apiV3 client.
export const getInsightSources = async (): Promise<InsightSources> => {
  const { response } = await apiV3<InsightSources>('v3/insights/sources');
  return response;
};

export const updateStaffingUnit = async (staffingInsightType: InsightUnit): Promise<void> => {
  await apiV3('v3/insights/staffing-unit', {
    method: 'POST',
    body: JSON.stringify({ staffing_insight_type: staffingInsightType }),
  });
};

export const useInsightSources = (departmentId: string | undefined) => {
  const { data, isLoading } = useQuery({
    queryKey: ['insight-sources', departmentId],
    queryFn: getInsightSources,
    enabled: Boolean(departmentId),
  });

  return { sources: data, loading: isLoading && Boolean(departmentId) };
};

export const useUpdateStaffingUnit = () => {
  const { mutateAsync, isLoading } = useMutation({
    mutationKey: ['update-staffing-unit'],
    mutationFn: updateStaffingUnit,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['insight-sources'] });
      client.invalidateQueries({ queryKey: ['zenchef-setup'] });
      client.invalidateQueries({ queryKey: ['zenchef-hourly-covers'] });
    },
  });

  return { saveStaffingUnit: mutateAsync, isSaving: isLoading };
};

/**
 * Units the department can staff from, in display order: the ones it has data
 * for, plus its current staffing unit (e.g. a turnover-less department still
 * set to CA keeps its CA brackets reachable).
 */
export const staffingUnits = (sources?: InsightSources): InsightUnit[] => {
  if (!sources) {
    return [];
  }
  const has: Record<InsightUnit, boolean> = {
    ca: sources.turnover,
    table_reservations: sources.reservations,
    number_of_events: sources.events,
  };
  return (['ca', 'table_reservations', 'number_of_events'] as InsightUnit[]).filter(
    (unit) => has[unit] || sources.staffing_insight_type === unit,
  );
};
