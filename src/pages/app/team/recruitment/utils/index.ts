import colors from '@/styles/colors';
import { CSSProperties } from 'react';
import { FormInstance } from 'antd';
import { RecruitmentApiError } from '@/api/recruitment';

export const copyText = async (text: string): Promise<boolean> => {
  if (!navigator.clipboard) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

export const apiErrorMessage = (e: unknown, fallback: string): string => {
  const err = e as Partial<RecruitmentApiError>;
  if (err?.status === 422)
    return Object.values(err.response?.errors ?? {}).flat()[0] || err.response?.message || fallback;
  return err?.response?.message || fallback;
};

const toNamePath = (key: string): (string | number)[] =>
  key.split('.').map((part) => (/^\d+$/.test(part) ? Number(part) : part));

export const applyFieldErrors = (form: FormInstance, e: unknown): boolean => {
  const err = e as Partial<RecruitmentApiError>;
  if (err?.status !== 422) return false;
  const entries = Object.entries(err.response?.errors ?? {});
  if (!entries.length) return false;
  form.setFields(entries.map(([key, msgs]) => ({ name: toNamePath(key), errors: msgs })));
  return true;
};

export const humanize = (s: string): string => {
  const spaced = s.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

export const humanizeSource = (value: string) => value.replace(/[_-]+/g, ' ').trim();

export const initials = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

export const saveBlob = (blob: Blob, filename: string) => {
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(href);
};

export const stageDotStyle = (color?: string): CSSProperties => ({
  display: 'inline-block',
  width: 8,
  height: 8,
  borderRadius: '50%',
  marginRight: 7,
  background: color || colors.grey,
});

export const toPlainText = (html: string): string => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
};
