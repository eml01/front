import { useEffect } from 'react';

/**
 * The tab a public page opens in: the company's name and its logo, rather
 * than the product's. The Cloudflare worker in front of shyfter.com already
 * rewrites both for crawlers and for the first paint; this keeps them right
 * everywhere else, on staging and as the visitor moves between the company
 * page and an offer, and puts everything back on the way out.
 */
export const usePageIdentity = (title?: string | null, iconUrl?: string | null): void => {
  useEffect(() => {
    if (!title) return undefined;
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);

  useEffect(() => {
    if (!iconUrl) return undefined;
    const links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]'));
    if (!links.length) return undefined;
    const previous = links.map((link) => link.getAttribute('href'));
    links.forEach((link) => link.setAttribute('href', iconUrl));
    return () => {
      links.forEach((link, index) => {
        const href = previous[index];
        if (href === null) link.removeAttribute('href');
        else link.setAttribute('href', href);
      });
    };
  }, [iconUrl]);
};

/**
 * The same sentence the worker puts in og:title, so the tab and the link
 * preview never disagree.
 */
export const companyPageTitle = (companyName?: string | null, tagline?: string | null): string | null => {
  if (!companyName) return null;
  return tagline ? `${companyName} - ${tagline}` : `${companyName} - Jobs`;
};
