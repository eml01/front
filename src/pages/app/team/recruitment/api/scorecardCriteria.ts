import recruitmentApi from '@/api/recruitment';
import { ScorecardCriterion, Wrapped } from '@/pages/app/team/recruitment/types';
import { CriterionResource, CriterionWritePayload } from '../types/scorecardCriteria';

const mapCriterion = (r: CriterionResource): ScorecardCriterion => ({
  id: r.id,
  name: r.name,
  description: r.description ?? null,
  order: r.order,
});

export const listScorecardCriteria = async (departmentId: string): Promise<ScorecardCriterion[]> => {
  const { response } = await recruitmentApi<{ data: CriterionResource[] }>(`${departmentId}/scorecard-criteria`);
  return response.data.map(mapCriterion).sort((a, b) => a.order - b.order);
};

export const createCriterion = async (
  departmentId: string,
  payload: CriterionWritePayload,
): Promise<ScorecardCriterion> => {
  const { response } = await recruitmentApi<Wrapped<CriterionResource>>(`${departmentId}/scorecard-criteria`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapCriterion(response.data);
};

export const updateCriterion = async (
  departmentId: string,
  id: string,
  payload: CriterionWritePayload,
): Promise<ScorecardCriterion> => {
  const { response } = await recruitmentApi<Wrapped<CriterionResource>>(`${departmentId}/scorecard-criteria/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapCriterion(response.data);
};

export const deleteCriterion = async (departmentId: string, id: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/scorecard-criteria/${id}`, { method: 'DELETE' });
};

export const reorderCriteria = async (departmentId: string, orderedIds: string[]): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/scorecard-criteria/reorder`, {
    method: 'POST',
    body: JSON.stringify({ criterionOrders: orderedIds.map((id, order) => ({ id, order })) }),
  });
};
