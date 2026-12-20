import { trackMatomoPage } from '@/lib/matomo';
import { trackScreen } from '@/lib/posthog';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Sends one PostHog pageview per navigation, named with the normalised screen name, and the
 * matching Matomo page view.
 *
 * Listens to `pathname` only: query params change on the same screen (a selected shift, a filter)
 * and must not count as a new view.
 */
export default function TrackScreen(): null {
  const { pathname } = useLocation();

  useEffect(() => {
    trackScreen(pathname);
    trackMatomoPage(pathname);
  }, [pathname]);

  return null;
}
