import api from '@/api';
import { McpServer } from '../types';

const EMPTY_STATUSES = [403, 404];

export const getMcpServers = async (): Promise<McpServer[]> => {
  try {
    const { response } = await api<{ data: McpServer[] }>(`settings/mcp`);
    return response.data;
  } catch (error) {
    if (EMPTY_STATUSES.includes((error as { status?: number })?.status ?? 0)) return [];
    throw error;
  }
};
