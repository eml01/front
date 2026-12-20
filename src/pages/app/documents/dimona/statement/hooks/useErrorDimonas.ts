import { IV4Dimona } from '@/types/dimona.model';
import { IUser } from '@/types/user.model';
import { useQuery } from '@tanstack/react-query';
import { Moment } from 'moment/moment';
import { getDimonasError } from '../api/index';

export const useErrorDimonas = (
  startDate: Moment,
  endDate: Moment,
  user?: IUser,
): {
  dimonas: IV4Dimona[];
  loading: boolean;
} => {
  const { data: dimonas = [], isLoading: loading } = useQuery({
    queryKey: ['get-dimonas-error', startDate, endDate, user?.recordId],
    queryFn: () => getDimonasError(startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD'), user?.recordId),
  });

  return {
    dimonas,
    loading,
  };
};
