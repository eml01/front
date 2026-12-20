import { useQuery } from '@tanstack/react-query';
import { getDpaeSettings } from '../api';

import type { DpaeSettings } from '../api';

const APE_REGEX = /^[0-9]{4}[A-Z]$/;
const URSSAF_REGEX = /^[0-9]{3}$/;

const normalizeApe = (value?: string | null): string =>
  (value ?? '').replace(/[^0-9A-Za-z]/g, '').toUpperCase();

/**
 * Fetches the DPAE settings for the active department and derives whether the
 * URSSAF parameters are complete enough to submit declarations.
 *
 * The required (blocking) fields mirror the backend validation: SIRET, APE/NAF
 * code and URSSAF code. URSSAF rejects declarations otherwise (e.g. error 03
 * for a missing/invalid APE code).
 */
export const useDpaeSettings = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['dpae-settings'],
    queryFn: (): Promise<DpaeSettings> => getDpaeSettings(),
  });

  const urssafEnabled = !!data?.urssaf_enabled;

  const missingFields: string[] = [];
  if (data) {
    const siret = (data.siret ?? '').replace(/[^0-9]/g, '');
    if (siret.length !== 14) missingFields.push('siret');
    if (!APE_REGEX.test(normalizeApe(data.ape_code))) missingFields.push('ape_code');
    if (!URSSAF_REGEX.test((data.urssaf_code ?? '').trim())) missingFields.push('urssaf_code');
  }

  return {
    settings: data,
    isLoading,
    urssafEnabled,
    missingFields,
    // Settings are "complete" only when URSSAF is enabled and every blocking field is valid.
    isComplete: !!data && urssafEnabled && missingFields.length === 0,
    // We can only judge completeness once the settings have loaded.
    isReady: !isLoading && !!data,
  };
};
