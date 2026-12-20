import { CSSProperties } from 'react';

/**
 * Threshold, in minutes, above which a delta stops being background noise.
 * Below it the value is coloured but flat; above it, it earns a tinted cell.
 */
export const MINOR_GAP_MINUTES = 60;

/**
 * Threshold, in minutes, above which a delta is worth an action. Only those
 * carry a solid pill, so a long report does not turn into a wall of colour.
 */
export const STRONG_GAP_MINUTES = 240;

const GREEN = '#00A651';
const GREEN_DARK = '#007A3C';
const GREEN_TINT = '#E7F6ED';
const RED = '#ED6E5D';
const RED_TEXT = '#D2604F';
const RED_DARK = '#C4483A';
const RED_TINT = '#FDEEEB';
const NEUTRAL = '#98A2B3';

/** `HH:MM` by default, decimal hours when the user asked for them. */
export const formatDuration = (minutes: number, decimals: boolean): string => {
  if (decimals) {
    return (minutes / 60).toFixed(1).replace('.', ',');
  }

  const absolute = Math.abs(minutes);

  return `${minutes < 0 ? '-' : ''}${String(Math.floor(absolute / 60)).padStart(2, '0')}:${String(absolute % 60).padStart(
    2,
    '0',
  )}`;
};

/** A zero delta reads as compliant, so it never carries a sign. */
export const formatSignedDuration = (minutes: number, decimals: boolean): string => {
  if (minutes === 0) {
    return decimals ? '0,0' : '00:00';
  }

  return `${minutes > 0 ? '+' : ''}${formatDuration(minutes, decimals)}`;
};

/** Whole numbers stay bare; halves keep the comma used everywhere else. */
export const formatDays = (value: number): string => {
  const rounded = Math.round(value * 10) / 10;

  return Number.isInteger(rounded) ? `${rounded}` : `${rounded}`.replace('.', ',');
};

/**
 * Four tiers rather than a systematic solid fill: over a hundred rows, only the
 * gaps that call for an action should pull the eye.
 */
export const deltaStyle = (minutes: number, bold = false): CSSProperties => {
  const base: CSSProperties = {
    fontSize: 12.5,
    fontVariantNumeric: 'tabular-nums',
    display: 'inline-block',
    whiteSpace: 'nowrap',
  };

  if (minutes === 0) {
    return { ...base, color: NEUTRAL, fontWeight: bold ? 600 : 400 };
  }

  const amplitude = Math.abs(minutes);
  const positive = minutes > 0;

  if (amplitude < MINOR_GAP_MINUTES) {
    return { ...base, color: positive ? GREEN : RED_TEXT, fontWeight: bold ? 600 : 500 };
  }

  if (amplitude < STRONG_GAP_MINUTES) {
    return {
      ...base,
      color: positive ? GREEN_DARK : RED_DARK,
      fontWeight: 600,
      background: positive ? GREEN_TINT : RED_TINT,
      padding: '2px 7px',
      borderRadius: 5,
    };
  }

  return {
    ...base,
    color: '#FFFFFF',
    fontWeight: 600,
    background: positive ? GREEN : RED,
    padding: '2px 7px',
    borderRadius: 5,
  };
};
