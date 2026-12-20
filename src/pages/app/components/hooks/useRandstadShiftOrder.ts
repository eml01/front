import { useQuery } from '@tanstack/react-query';
import { getRandstadShiftOrder } from '../api';

// Statuses the order no longer moves on by itself, so polling can stop.
// `pending`/`sent` are still awaiting Randstad, and `ready_for_delete` resolves to
// `deleted` (or is superseded by a fresh order on republish).
const TERMINAL_STATUSES = ['accepted', 'failed', 'rejected', 'deleted'];

export const useRandstadShiftOrder = (shiftId: string, enabled = true) => {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['get-randstad-shift-order', shiftId],
    queryFn: () => getRandstadShiftOrder(shiftId),
    enabled: !!shiftId && enabled,
    // The order row is written asynchronously (v3 publish -> RPC -> v4 queue ->
    // Randstad), so the first read after publishing normally finds nothing. The
    // drawer stays mounted, and the app sets refetchOnWindowFocus: false with no
    // invalidation anywhere, so without an interval the status would stay stale
    // until a full page reload. Follow the order until it settles.
    refetchInterval: (order) => (!order || !TERMINAL_STATUSES.includes(order.status) ? 5000 : false),
  });

  return {
    order: data ?? null,
    loading: isLoading,
    fetching: isFetching,
    refetch,
  };
};
