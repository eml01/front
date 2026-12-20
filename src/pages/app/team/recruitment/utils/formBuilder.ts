import { FormField } from '@/pages/app/team/recruitment/types';

export const isVirtualDefault = (f: FormField) => f.isDefault && !f.isActive;
export const keyOf = (f: FormField) => f.id || f.name;

export const slugify = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
