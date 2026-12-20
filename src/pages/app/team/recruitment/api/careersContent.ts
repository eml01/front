import apiV3 from '@/api/v3';

export type GeneratedCareersContent = {
  tagline: string;
  about: string;
};

export type CareersPhoto = {
  id: number;
  alt: string;
  photographer: string;
  thumb: string | null;
  url: string | null;
};

type GenerateHints = {
  sector?: string;
  foundedYear?: number | null;
  tagline?: string;
  about?: string;
};

// Both endpoints live on the main V3 API: that is where the Anthropic client,
// the ai_usage accounting and the Pexels key live.
export const generateCareersContent = async (
  departmentId: string,
  hints: GenerateHints,
): Promise<GeneratedCareersContent> => {
  const { response } = await apiV3<{ success: boolean; tagline: string; about: string }>(
    'v3/careers-content/generate',
    {
      method: 'POST',
      body: JSON.stringify({
        department_id: Number(departmentId),
        sector: hints.sector || undefined,
        founded_year: hints.foundedYear ?? undefined,
        tagline: hints.tagline || undefined,
        about: hints.about || undefined,
      }),
    },
  );
  return { tagline: response.tagline, about: response.about };
};

export const searchCareersPhotos = async (departmentId: string, query: string): Promise<CareersPhoto[]> => {
  const { response } = await apiV3<{ success: boolean; photos: CareersPhoto[] }>(
    `v3/careers-content/photos?department_id=${encodeURIComponent(departmentId)}&query=${encodeURIComponent(query)}`,
  );
  return response.photos ?? [];
};
