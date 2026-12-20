import { PublicJob } from '@/pages/public/recruitment/types';

export const salaryLabel = (job: PublicJob): string | null => {
  if (job.salaryMin == null && job.salaryMax == null) return null;
  const range = [job.salaryMin, job.salaryMax].filter((v) => v != null).join(' – ');
  return `${range} ${job.currency}`;
};
