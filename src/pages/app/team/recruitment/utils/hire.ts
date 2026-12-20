import { CandidateDetails } from '@/pages/app/team/recruitment/types';
import { PendingCollaboratorPayload } from '@/pages/app/team/recruitment/types/applications';

const LANGUAGE_IDS: Record<string, number> = { fr: 1, nl: 2, en: 3, es: 4 };

export const languageId = (code?: string | null): number | undefined =>
  code ? LANGUAGE_IDS[code.toLowerCase()] : undefined;

export const buildAddress = (c: CandidateDetails): PendingCollaboratorPayload['address'] => {
  const address = {
    street: c.address ?? undefined,
    zipCode: c.zip ?? undefined,
    city: c.city ?? undefined,
    // The candidate country can be a free-text name (address autocomplete); the
    // backend only accepts an ISO-2 code, so anything else is left out.
    countryCode: c.country && /^[A-Za-z]{2}$/.test(c.country) ? c.country.toUpperCase() : undefined,
  };
  return Object.values(address).some(Boolean) ? address : undefined;
};
