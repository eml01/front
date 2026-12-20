import rc from './tokens';

type Tint = { bg: string; fg: string };

const FALLBACK: Tint = { bg: rc.surfaceAlt, fg: rc.textMuted };

const parseHex = (hex: string): [number, number, number] | null => {
  const raw = hex.trim().replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((ch) => ch + ch).join('') : raw;
  if (full.length !== 6 || !/^[0-9a-f]{6}$/i.test(full)) return null;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
};

/**
 * Derive a tinted pill from a stage colour, the way the Recrutement design does:
 * a very light wash of the hue behind text of the same hue, darkened enough to
 * stay readable. Stage colours are author-chosen, so anything unparseable falls
 * back to the neutral pill rather than producing an unreadable pair.
 */
export const stageTint = (color?: string | null): Tint => {
  if (!color) return FALLBACK;
  const rgb = parseHex(color);
  if (!rgb) return FALLBACK;

  const [r, g, b] = rgb;
  // 10% of the hue over white reproduces the design's wash.
  const bg = `rgba(${r}, ${g}, ${b}, 0.1)`;
  // Blend 45% toward the darkest text colour so light hues stay legible.
  const dark = parseHex(rc.text) as [number, number, number];
  const mix = (a: number, d: number) => Math.round(a * 0.55 + d * 0.45);
  const fg = `rgb(${mix(r, dark[0])}, ${mix(g, dark[1])}, ${mix(b, dark[2])})`;

  return { bg, fg };
};

/**
 * The same hue, worn loud: a trial is the one stage where someone is expected
 * on site, so its pill is filled rather than washed. The hue is darkened a
 * fifth of the way to the text colour first, otherwise white on a light
 * author-chosen colour would not be readable.
 */
export const stageSolid = (color?: string | null): Tint => {
  const rgb = color ? parseHex(color) : null;
  if (!rgb) return FALLBACK;

  const dark = parseHex(rc.text) as [number, number, number];
  const mix = (a: number, d: number) => Math.round(a * 0.8 + d * 0.2);
  const [r, g, b] = rgb;

  return { bg: `rgb(${mix(r, dark[0])}, ${mix(g, dark[1])}, ${mix(b, dark[2])})`, fg: '#ffffff' };
};

export default stageTint;
