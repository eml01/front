import recruitmentApi from '@/api/recruitment';
import { Paginated } from '@/pages/app/team/recruitment/types';
import { CandidateResource, CandidateSummary } from '../types/candidates';

export const listCandidates = async (
  departmentId: string,
  params: { search?: string; perPage?: number } = {},
): Promise<CandidateSummary[]> => {
  const q = new URLSearchParams();
  if (params.search) q.append('search', params.search);
  q.append('perPage', String(params.perPage ?? 20));
  const { response } = await recruitmentApi<Paginated<CandidateResource>>(`${departmentId}/candidates?${q.toString()}`);
  return response.data.map((c) => ({ id: c.id, firstName: c.firstName, lastName: c.lastName, email: c.email }));
};
