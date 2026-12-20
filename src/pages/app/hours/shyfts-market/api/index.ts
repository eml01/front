import apiV3 from "@/api/v3";
import { IHeaderBadges } from '@/types/header-badges.model';

export const getBadges = async (sectionId?: string) => {
  const { response } = await apiV3<IHeaderBadges>(
    `v3/operations/getBadges${sectionId ? `?sectionId=${sectionId}` : ''}`,
  );
  return response;
};
