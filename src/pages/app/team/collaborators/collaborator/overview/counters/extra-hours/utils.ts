import moment from 'moment';
import { PASTEL_COLORS } from './styles';

/**
 * Calculate column indices based on which columns are visible
 */
export const calculateColumnIndices = (
  hasPlanning: boolean,
  hasClocking: boolean,
  hasContract: boolean,
): {
  plannedIndex: number;
  clockingIndex: number;
  contractIndex: number;
  balanceIndex: number;
} => {
  // Base columns: Date (0), Type (1)
  let plannedIndex = hasPlanning ? 2 : -1;
  let clockingIndex = hasClocking ? (hasPlanning ? 3 : 2) : -1;
  let contractIndex = hasContract ? (hasPlanning && hasClocking ? 4 : hasPlanning || hasClocking ? 3 : 2) : -1;
  let balanceIndex = 1 + (hasPlanning ? 1 : 0) + (hasClocking ? 1 : 0) + (hasContract ? 1 : 0);

  return { plannedIndex, clockingIndex, contractIndex, balanceIndex };
};

/**
 * Get a deterministic pastel color based on a seed string
 */
export const getPastelColor = (seed: string): string => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  const index = Math.abs(hash) % PASTEL_COLORS.length;
  return PASTEL_COLORS[index];
};

/**
 * Detect duplicate dates and assign colors
 */
export const getDateColors = (dataSource: Array<{ date: string }> | null): Map<string, string> => {
  if (!dataSource) return new Map<string, string>();

  const dateCounts = new Map<string, number>();
  dataSource.forEach((record) => {
    const dateKey = moment(record.date).format('YYYY-MM-DD');
    dateCounts.set(dateKey, (dateCounts.get(dateKey) || 0) + 1);
  });

  const colorMap = new Map<string, string>();
  dateCounts.forEach((count, date) => {
    if (count > 1) {
      colorMap.set(date, getPastelColor(date));
    }
  });

  return colorMap;
};

/**
 * Get balance cell background color based on value and view mode
 */
export const getBalanceCellColor = (balancePlanned: number, balanceClocked: number, hasClocking: boolean): string => {
  const balance = hasClocking ? balanceClocked : balancePlanned;
  if (balance < 0) return '#f8d8d8';
  if (balance === 0) return '#F2F2F2';
  return '#D8E8D8';
};

/**
 * Convert contract hours from minutes to hours string
 */
export const contractHoursToHoursString = (contractHours: number | undefined): string | null => {
  if (!contractHours) return null;
  return (contractHours / 60).toFixed(2).replace(/\.?0+$/, '');
};
