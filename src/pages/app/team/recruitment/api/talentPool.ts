import recruitmentApi from '@/api/recruitment';
import { Paginated, TalentPoolEntry } from '@/pages/app/team/recruitment/types';
import { TalentPoolEntryResource, TalentPoolListParams, TalentPoolListResult } from '../types/talentPool';
import { toQuery } from './query';

const mapEntry = (r: TalentPoolEntryResource): TalentPoolEntry => ({
  id: r.id,
  candidateId: r.candidateId,
  candidateName: r.candidate ? `${r.candidate.firstName} ${r.candidate.lastName}` : '',
  addedByName: r.addedBy?.name ?? '',
  notes: r.notes,
  createdAt: r.createdAt,
  originalJobTitle: r.originalApplication?.jobTitle ?? null,
  originalAppliedAt: r.originalApplication?.appliedAt ?? null,
  originalApplicationId: r.originalApplication?.id ?? null,
  spokenLanguages: r.spokenLanguages ?? [],
});

export const listTalentPool = async (
  departmentId: string,
  params: TalentPoolListParams = {},
): Promise<TalentPoolListResult> => {
  const { response } = await recruitmentApi<Paginated<TalentPoolEntryResource>>(
    `${departmentId}/talent-pool${toQuery({ ...params, perPage: params.perPage ?? 15 })}`,
  );
  return { entries: response.data.map(mapEntry), meta: response.meta };
};

export const addToTalentPool = async (departmentId: string, candidateId: string, notes?: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/talent-pool`, {
    method: 'POST',
    body: JSON.stringify({ candidateId, notes }),
  });
};

export const removeFromTalentPool = async (departmentId: string, candidateId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/talent-pool/candidates/${candidateId}`, { method: 'DELETE' });
};

export const attachToJob = async (
  departmentId: string,
  candidateId: string,
  jobId: string,
  notes?: string,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/talent-pool/candidates/${candidateId}/attach-to-job`, {
    method: 'POST',
    body: JSON.stringify({ jobId, notes }),
  });
};
