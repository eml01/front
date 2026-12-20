import { useQuery } from '@tanstack/react-query';
import { getRandstadPositions } from '../api';
import { RandstadPosition } from '../types';

export const useRandstadPositions = (enabled: boolean = true) => {
  const { data: positions = [], isLoading: loading } = useQuery({
    queryKey: ['get-randstad-positions'],
    queryFn: () => getRandstadPositions(),
    enabled,
  });

  return { positions: positions as RandstadPosition[], loading };
};
