import { PublicCaptureView } from '@/pages/public/recruitment/types';
import { useQuery } from '@tanstack/react-query';
import { getCapture } from '../api';

const KEY = 'public-recruitment-capture';

type CaptureResult = {
  capture: PublicCaptureView | null;
  loading: boolean;
  notFound: boolean;
};

export const useCapture = (slug: string): CaptureResult => {
  const { data, isLoading, isFetching, isError } = useQuery({
    queryKey: [KEY, slug],
    queryFn: () => getCapture(slug),
    enabled: !!slug,
  });
  return { capture: data ?? null, loading: isLoading && isFetching, notFound: isError };
};
