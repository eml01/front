import api from '@/api';
import apiV3 from '@/api/v3';
import { IUser } from '@/types/user.model';
import {
  V4AcertaProfileUpdatePayload,
  V4EasyPayChildren,
  V4EasyPayCreatePayload,
  V4EasyPayEditPayload,
  V4EasyPayProfileUpdatePayload,
  V4GetProfileEbloxResponse,
  V4GetProfileHrContractsResponse,
  V4GetProfileResponse,
  V4GetSettingsResponse,
  V4ProfileEbloxUpdatePayload,
  V4UpdateProPreferencesResponse,
  V4UpdateProUserResponse,
  V4UpdateProUserUpdatePayload,
} from '../types/profile.types';

export const getProfile = async (userRecordId: string) => {
  const { response } = await api<V4GetProfileResponse>(`profiles/${userRecordId}`);
  return response;
};

export const createFamilySituation = async (userRecordId: string, payload: any) => {
  const { response } = await api(`profiles/${userRecordId}/family-situations`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response;
};

export const editFamilySituation = async (userRecordId: string, familySituationId: string, payload: any) => {
  const { response } = await api(`profiles/${userRecordId}/family-situations/${familySituationId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};

export const deleteFamilySituation = async (userRecordId: string, familySituationId: string) => {
  const { response } = await api(`profiles/${userRecordId}/family-situations/${familySituationId}`, {
    method: 'DELETE',
  });
  return response;
};

export const createAddress = async (userRecordId: string, payload: any) => {
  const { response } = await api(`profiles/${userRecordId}/addresses`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response;
};

export const editAddress = async (userRecordId: string, addressId: string, payload: any) => {
  const { response } = await api(`profiles/${userRecordId}/addresses/${addressId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};

export const deleteAddress = async (userRecordId: string, addressId: string) => {
  const { response } = await api(`profiles/${userRecordId}/addresses/${addressId}`, {
    method: 'DELETE',
  });
  return response;
};

export const getProfileHrContracts = async (
  userRecordId: string | undefined,
  dates: [moment.Moment, moment.Moment],
  page: number,
) => {
  const { response } = await api<V4GetProfileHrContractsResponse>(
    `profiles/${userRecordId}/hr-contracts?start=${dates[0].format('YYYY-MM-DD')}&end=${dates[1].format(
      'YYYY-MM-DD',
    )}&page=${page}`,
  );
  return response;
};

export const createProfileHrContract = async (userRecordId: string, payload: any) => {
  const { response } = await api(`profiles/${userRecordId}/hr-contracts`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response;
};

export const editProfileHrContract = async (userRecordId: string, profileHrContractId: string, payload: any) => {
  const { response } = await api(`profiles/${userRecordId}/hr-contracts/${profileHrContractId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};

export const deleteProfileHrContract = async (userRecordId: string, profileHrContractId: string, payload: any) => {
  const { response } = await api(`profiles/${userRecordId}/hr-contracts/${profileHrContractId}`, {
    method: 'DELETE',
    body: JSON.stringify(payload),
  });
  return response;
};

export const getSettings = async () => {
  const { response } = await api<V4GetSettingsResponse>(`settings/attentia`);
  return response;
};

export const editSettings = async (payload: any) => {
  const { response } = await api(`settings/attentia`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};

export const updateRanking = async (recordId: string, payload: any) => {
  const { response } = await api<null>(`profiles/${recordId}/ranking`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response;
};

export const getUsers = async (section?: string) => {
  const { response } = await apiV3<{ users: IUser[] }>(`v3/users${section ? `?sectionId=${section}` : ''}`);
  return response;
};

export const getInactiveUsers = async () => {
  const { response } = await apiV3<{ users: IUser[] }>('v3/users?inactive=true');
  return response;
};

export const createEasyPayChild = async (userRecordId: string, payload: V4EasyPayCreatePayload) => {
  const { response } = await api<{ data: V4EasyPayChildren }>(`profiles/${userRecordId}/children`, {
    method: 'POST',
    body: JSON.stringify({
      name: payload.name,
      birthDate: payload.birthDate,
      type: payload.type,
    }),
  });
  return response;
};

export const editEasyPayChild = async (userRecordId: string, payload: V4EasyPayEditPayload) => {
  const { response } = await api<{ data: V4EasyPayChildren }>(`profiles/${userRecordId}/children/${payload.id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: payload.name,
      birthDate: payload.birthDate,
      type: payload.type,
    }),
  });
  return response;
};

export const deleteEasyPayChild = async (userRecordId: string, childId: string, force?: boolean) => {
  const { response } = await api(`profiles/${userRecordId}/children/${childId}`, {
    method: 'DELETE',
    body: force ? JSON.stringify({ force }) : undefined,
  });
  return response;
};

export const updateEasyPayProfile = async (userRecordId: string, payload: V4EasyPayProfileUpdatePayload) => {
  const { response } = await api(`profiles/${userRecordId}/easy-pay`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};

export const getUpdateProUser = async (userRecordId: string) => {
  const { response } = await api<{ data: V4UpdateProUserResponse }>(
    `update-pro/employees/${userRecordId}`,
  );

  return response.data;
};

export const getUpdateProPreferenceDetails = async () => {
  const { response } = await api<{ data: V4UpdateProPreferencesResponse }>(
    `update-pro/references-details`,
  );

  return response;
};

export const syncWithUpdatePro = async (userId: string, payload?: Partial<V4UpdateProUserUpdatePayload>) => {
  const { response } = await api<null>(`update-pro/employees/${userId}/push`, {
    method: 'POST',
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });

  return response;
};

export const updateUPUser = async (userId: string, payload: V4UpdateProUserUpdatePayload) => {
  const { response } = await api<null>(`update-pro/employee/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return response;
};

export const updateAcertaProfile = async (userRecordId: string, payload: V4AcertaProfileUpdatePayload) => {
  const { response } = await api(`profiles/${userRecordId}/acerta`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};

export const getProfileEblox = async (userRecordId: string) => {
  const { response } = await api<V4GetProfileEbloxResponse>(`profiles/${userRecordId}/eblox`);
  return response.data;
};

export const updateProfileEblox = async (userRecordId: string, payload: V4ProfileEbloxUpdatePayload) => {
  const { response } = await api<V4GetProfileEbloxResponse>(`profiles/${userRecordId}/eblox`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const getRandstadTalentLocations = async (randstadTalentId: string) => {
  const { response } = await api<{ data: string[] }>(`randstad/talents/${randstadTalentId}/locations`);
  return response.data;
};

export const generateAutoScheduleModels = async (userRecordId: string, departmentId: string) => {
  const { response } = await api<null>(
    `profiles/${userRecordId}/schedule-models/generate?departmentId=${departmentId}`,
    { method: 'POST' },
  );
  return response;
};
