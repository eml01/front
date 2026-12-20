import { Paginated, TalentPoolEntry } from '@/pages/app/team/recruitment/types';

export type TalentPoolEntryResource = {
  id: string;
  candidateId: string;
  notes: string | null;
  createdAt: string;
  candidate?: { id: string; firstName: string; lastName: string } | null;
  addedBy?: { id: string; name: string; email: string } | null;
  originalApplication?: { id?: string; jobId: string; jobTitle: string; appliedAt: string | null } | null;
  spokenLanguages?: string[] | null;
};

export type TalentPoolListParams = {
  search?: string;
  employmentType?: string;
  availabilityDays?: string[];
  availabilityParts?: string[];
  spokenLanguageIds?: string[];
  perPage?: number;
  page?: number;
};

export type TalentPoolListResult = {
  entries: TalentPoolEntry[];
  meta: Paginated<TalentPoolEntryResource>['meta'];
};
