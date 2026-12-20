import { useEffect, useState } from 'react';

/**
 * The V4 banner's height above the header, 0 while it is hidden. Stylesheets
 * read it as the `--v4-banner` CSS variable (`top: var(--v4-banner, 0px)`);
 * the few places that need a number (an Affix's offset) subscribe here.
 */
export const V4_BANNER_HEIGHT = 28;

let height = 0;
const listeners = new Set<(height: number) => void>();

export const setV4BannerHeight = (next: number) => {
  height = next;
  document.documentElement.style.setProperty('--v4-banner', `${next}px`);
  listeners.forEach((listener) => listener(next));
};

export const useV4BannerHeight = () => {
  const [value, setValue] = useState(height);
  useEffect(() => {
    listeners.add(setValue);
    setValue(height);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
};
