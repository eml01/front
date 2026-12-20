import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';

const SUPPORTED = ['en', 'fr', 'nl', 'es'];

export const useQueryLanguage = (fallback?: string): void => {
  const { i18n } = useTranslation();
  const { search } = useLocation();
  // The fallback (usually the job's translation language) may only decide the
  // INITIAL language. Once applied, it must never override the visitor's own
  // pick from the language switcher: a job without the chosen translation
  // falls back to another language server-side, and re-syncing on that value
  // would snap the whole page back.
  const fallbackApplied = useRef(false);

  useEffect(() => {
    const lng = new URLSearchParams(search).get('lng');
    if (lng && SUPPORTED.includes(lng)) {
      fallbackApplied.current = true;
      if (i18n.language !== lng) i18n.changeLanguage(lng);
      return;
    }

    if (fallbackApplied.current) return;

    if (fallback && SUPPORTED.includes(fallback)) {
      fallbackApplied.current = true;
      if (i18n.language.slice(0, 2) !== fallback) i18n.changeLanguage(fallback);
    }
  }, [search, fallback, i18n]);
};
