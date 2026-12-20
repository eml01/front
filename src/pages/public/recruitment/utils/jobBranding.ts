import { Branding, PublicJob } from '@/pages/public/recruitment/types';
import { NEUTRAL_BRANDING } from '../api';

export const jobBranding = (job: PublicJob | null | undefined): Branding => ({
  ...NEUTRAL_BRANDING,
  name: job?.department?.name ?? NEUTRAL_BRANDING.name,
  logoUrl: job?.department?.logoUrl ?? NEUTRAL_BRANDING.logoUrl,
});
