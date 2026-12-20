/**
 * Recruitment design tokens.
 *
 * Values come from the Shyfter design system (colors_and_type.css) as used by
 * the Recrutement design, measured screen by screen. They are scoped to this
 * module on purpose: `@/styles/colors` is the legacy app-wide palette and
 * changing it would repaint every other screen in Shyfter.
 */

export const rc = {
  // Surfaces
  canvas: '#F2F4F7', // grey-100, the page behind the cards
  surface: '#FFFFFF',
  surfaceAlt: '#F9FAFB', // grey-50, table header / toolbar bands
  tint: '#ECFFF6', // green-light, soft green blocks
  tintStrong: '#D6FBE8', // green-light-2

  // Lines
  line: '#EAECF0', // grey-150, card borders and dividers
  lineStrong: '#D0D5DD', // grey-200, inputs

  // Text
  text: '#1F2C3D', // grey-900
  textBody: '#475467', // grey-600
  textMuted: '#51657A', // grey-500, labels
  textFaint: '#98A2B3', // grey-300, captions and placeholders

  // Brand
  green: '#22EF84', // green-flash, CTA fill
  greenHover: '#1AD876',
  greenPress: '#14B663',
  teal: '#005961', // green-dark, deltas and dark bands

  // Status hues, used sparingly for stage colours and data viz
  orange: '#F59E5C',
  pink: '#EC6390',
  red: '#E0413F',
  purple: '#7C5BD6',
  blue: '#3F8CD6',
  greyStatus: '#8A9AAD',

  // Radii
  radiusSm: 8,
  radiusMd: 10,
  radiusLg: 16,
  radiusPill: 999,
} as const;

export default rc;
