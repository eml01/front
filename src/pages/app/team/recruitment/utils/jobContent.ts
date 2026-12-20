import DOMPurify from 'dompurify';
import { JobContentSource } from '@/pages/app/team/recruitment/types/jobs';

export const jobParagraphs = (text: string | null): string[] =>
  (text ?? '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

export const jobLines = (text: string | null): string[] =>
  (text ?? '')
    .split(/\n+/)
    .map((l) => l.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);

export const looksLikeHtml = (text: string | null | undefined): boolean => !!text && /<[a-z][\s\S]*>/i.test(text);

export const sanitizeHtml = (html: string): string => DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });

export const hasJobContent = (content: JobContentSource): boolean =>
  jobParagraphs(content.description ?? null).length > 0 ||
  jobLines(content.requirements ?? null).length > 0 ||
  jobLines(content.responsibilities ?? null).length > 0 ||
  jobLines(content.benefits ?? null).length > 0 ||
  jobLines(content.conclusion ?? null).length > 0;
