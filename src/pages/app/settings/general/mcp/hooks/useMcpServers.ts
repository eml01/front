import { useAppState } from '@/hooks/use-app-state';
import { useQuery } from '@tanstack/react-query';
import { getMcpServers } from '../api';
import { McpServer } from '../types';

export const useMcpServers = (
  enabled = true,
): {
  servers?: McpServer[];
  loading: boolean;
} => {
  const { activeDepartmentId } = useAppState();
  const { data: servers, isLoading: loading } = useQuery({
    queryKey: ['get-mcp-servers', activeDepartmentId],
    queryFn: () => getMcpServers(),
    enabled: enabled && !!activeDepartmentId,
    retry: false,
  });

  return { servers, loading };
};
