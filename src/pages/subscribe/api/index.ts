import api from '@/api';
import { CreateSubscriptionPayload, SubscriptionConfig } from '../types';

export const getSubscription = async (publicUrl: string) => {
  const { response } = await api<SubscriptionConfig>(`subscription/${publicUrl}`, { isPublic: true });
  return response;
};

export const createSubscription = async (payload: CreateSubscriptionPayload) => {
  const { response } = await api<null>(`subscription`, {
    method: 'POST',
    body: JSON.stringify(payload),
    isPublic: true,
  });
  return response;
};
