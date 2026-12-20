import { DimonaConsult } from '../types';
import { getDimonaConsult } from '../api';
import { useQuery } from '@tanstack/react-query';

export const useDimonaConsult = () => {
  const { data: dimonaConsult = {}, isLoading: loading } = useQuery({
    queryKey: ['get-dimona-consult'],
    queryFn: () => getDimonaConsult(),
  });

  return {
    loading,
    dimonaConsult: dimonaConsult as DimonaConsult,
  };
};
