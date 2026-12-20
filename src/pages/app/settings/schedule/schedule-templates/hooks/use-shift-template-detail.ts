import { useQuery } from '@tanstack/react-query';
import { getShiftTemplateShifts } from '../api';

export const useShiftTemplateDetail = (templateId: string | null) => {
  const { data: shifts = [], isLoading: loadingDetail } = useQuery({
    queryKey: ['shift-template-detail', templateId],
    queryFn: () => getShiftTemplateShifts(templateId!),
    enabled: !!templateId,
  });

  return {
    shifts,
    loadingDetail,
  };
};
