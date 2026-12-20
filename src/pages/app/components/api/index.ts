import api from '@/api';
import {
  RandstadPosition,
  RandstadTalent,
  V4Notification,
  v4PrintSchedulePayload,
  V4ShiftExtraInfo,
  V4TagsResponse,
} from '@/pages/app/components/types';
import { ResponseWithPagination } from '@/types/api';
import { RandstadShiftOrder } from '@/types/shift.model';

export const printSchedule = async (payload: v4PrintSchedulePayload, directDownload: boolean) => {
  const response = await api<any>('schedule/export', {
    method: 'POST',
    body: JSON.stringify(payload),
    responseType: directDownload ? 'blob' : 'json',
  });

  return response;
};

export const getShiftExtraInfo = async (shiftId: string) => {
  const response = await api<V4ShiftExtraInfo>(`shifts/${shiftId}/extra-info`, {
    method: 'GET',
  });

  return response.response;
};

export const getAllNotifications = async (page: number) => {
  const response = await api<ResponseWithPagination<V4Notification[]>>(`notifications?per_page=5&page=${page}`, {
    method: 'GET',
  });

  return response.response;
};

export const markNotificationAsRead = async (notificationId: string) => {
  return await api<any>(`notifications/${notificationId}/mark-as-read`, {
    method: 'PATCH',
  });
};

export const clearPageNotifications = async (notificationsIds: string[]) => {
  const response = await api<any>('notifications/clear', {
    method: 'PATCH',
    body: JSON.stringify({ ids: notificationsIds }),
  });

  return response.response.data;
};

export const getAllUnreadNotifications = async (page: number) => {
  const response = await api<ResponseWithPagination<V4Notification[]>>(
    `notifications/list-unread?per_page=5&page=${page}`,
    {
      method: 'GET',
    },
  );

  return response.response;
};

export const clearAllNotifications = async () => {
  const response = await api<any>('notifications/clear-all', {
    method: 'PATCH',
  });

  return response.response.data;
};

export const getSmartAnalyticsStatus = async (accountId: string) => {
  const response = await api<V4ShiftExtraInfo>(`analytics/smart/accounts/${accountId}/isFeatureActive`, {
    method: 'GET',
  });

  return response.response;
};

// Paginated server-side, per_page capped at 50.
export const getTags = async () => {
  const getPage = async (page: number) =>
    (await api<ResponseWithPagination<V4TagsResponse[]>>(`parameters/schedule/tags?per_page=50&page=${page}`)).response;

  const first = await getPage(1);
  const rest = await Promise.all(Array.from({ length: first.meta.last_page - 1 }, (_, i) => getPage(i + 2)));
  return [first, ...rest].flatMap((page) => page.data);
};

export const updateShiftTags = async (shiftId: string, tagIds: string[]) => {
  const { response } = await api<null>(`parameters/schedule/shifts/${shiftId}/tags`, {
    method: 'PUT',
    body: JSON.stringify({ tagIds }),
  });
  return response;
};

export const getRandstadLocations = async () => {
  const { response } = await api<{ data: string[] }>('randstad/locations');
  return response.data;
};

export const getRandstadPositions = async () => {
  const { response } = await api<{ data: RandstadPosition[] }>('randstad/location-positions');
  return response.data;
};

export const updateRandstadProfilePosition = async (profileId: string, randstadPositionId: string | null) => {
  const { response } = await api<null>(`randstad/profiles/${profileId}/position`, {
    method: 'PATCH',
    body: JSON.stringify({ randstadPositionId }),
  });
  return response;
};

export const getRandstadTalents = async (params: {
  locationId?: string;
  search?: string;
  page?: number;
  perPage?: number;
}) => {
  // The v4 `api` wrapper parses the endpoint through `new URL()` and appends
  // `departmentId` (and auth) via `searchParams`, so a query string embedded
  // here composes correctly with the wrapper's own params.
  const query = new URLSearchParams();
  if (params.locationId) {
    query.append('locationId', params.locationId);
  }
  if (params.search) {
    query.append('search', params.search);
  }
  if (params.page) {
    query.append('page', `${params.page}`);
  }
  if (params.perPage) {
    query.append('perPage', `${params.perPage}`);
  }
  const queryString = query.toString();
  const { response } = await api<ResponseWithPagination<RandstadTalent[]>>(
    `randstad/talents${queryString ? `?${queryString}` : ''}`,
  );
  return response;
};

export const linkRandstadTalent = async (talentId: string) => {
  const { response } = await api<{ data: { recordId: string; userId: string } }>(
    `randstad/talents/${talentId}/link`,
    {
      method: 'POST',
    },
  );
  return response.data;
};

export const getRandstadShiftOrder = async (shiftId: string): Promise<RandstadShiftOrder | null> => {
  const { response } = await api<{ data: RandstadShiftOrder | null }>(`randstad/shifts/${shiftId}/order`);
  return response.data ?? null;
};

export const syncShiftToRandstad = async (shiftId: string): Promise<{ message: string }> => {
  // 202 on queued; the v4 `api` wrapper throws on 409 (not eligible) with
  // `status` + parsed `response` body attached to the error.
  const { response } = await api<{ message: string }>(`randstad/shifts/${shiftId}/sync`, {
    method: 'POST',
  });
  return response;
};
