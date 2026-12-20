/**
 * Shyfter design system tokens used by the public pricing offer page.
 *
 * Copied as plain values rather than imported: this page is public, standalone and must not
 * depend on the app theme, and the design system css is not bundled in the frontend.
 * Source: shyfter-design-system colors_and_type.css (Brand guidelines 2026).
 */
export const T = {
  greenFlash: '#22EF84',
  greenFlashHover: '#1AD876',
  /** Lit state of the confirm button right after a pack is picked. */
  greenFlashHighlight: '#6FE89A',
  greenFlashRing: 'rgba(34, 239, 132, 0.28)',
  greenDark: '#005961',
  greenLight: '#ECFFF6',
  greenLight2: '#D6FBE8',

  grey900: '#1F2C3D',
  grey500: '#51657A',
  grey300: '#98A2B3',
  grey150: '#EAECF0',
  grey50: '#F9FAFB',
  white: '#FFFFFF',

  fg1: '#1F2C3D',
  fg2: '#51657A',
  fg3: '#98A2B3',
  border1: '#EAECF0',
  border2: '#CFD6DF',
  bgTint: '#ECFFF6',

  shadow2: '0 4px 12px rgba(31, 44, 61, 0.08), 0 1px 3px rgba(31, 44, 61, 0.04)',
  shadow3: '0 12px 32px rgba(31, 44, 61, 0.10), 0 4px 8px rgba(31, 44, 61, 0.05)',
  shadowGreen: '0 8px 24px rgba(34, 239, 132, 0.30)',

  fontSans: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  fontDisplay: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",

  heroGradient:
    'radial-gradient(circle at 12% 30%, rgba(2,220,107,0.28), rgba(2,220,107,0) 26%), radial-gradient(circle at 88% 80%, rgba(2,220,107,0.34), rgba(2,220,107,0) 30%)',
} as const;
