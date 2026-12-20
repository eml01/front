import { getDistanceFromLatLonInKm } from '@/utils';

/** A point a clocking's position is measured to: the scanned place, as the API sends it. */
export interface ClockingReference {
  id: number;
  name: string | null;
  latitude: number;
  longitude: number;
}

/** What the timesheets report gives about where a clocking was made. */
export interface ClockingPositions {
  start_latitude?: string | number | null;
  start_longitude?: string | number | null;
  end_latitude?: string | number | null;
  end_longitude?: string | number | null;
  start_reference?: ClockingReference | null;
  end_reference?: ClockingReference | null;
}

interface DepartmentAddress {
  lat?: string | null;
  lng?: string | null;
}

const coordinate = (value: string | number | null | undefined): number => parseFloat(String(value || '0')) || 0;

/**
 * How far, in km, a clocking's entry and exit were from where they should have been: the place whose
 * code was scanned, which the API sends as `start_reference` / `end_reference`, or else the
 * department's address. A department working on several sites has its office's address, and every
 * clocking at a site 5 km away was flagged as outside the range (BUG-5306). A position not recorded
 * is not held against the clocking: it counts as on the spot.
 */
export const clockingDistancesInKm = (
  record: ClockingPositions,
  department?: DepartmentAddress,
): { clockIn: number; clockOut: number } => {
  const office = { latitude: coordinate(department?.lat), longitude: coordinate(department?.lng) };

  const distance = (
    latitude: string | number | null | undefined,
    longitude: string | number | null | undefined,
    reference: ClockingReference | null | undefined,
  ): number => {
    const from = reference || office;

    return getDistanceFromLatLonInKm(
      coordinate(latitude) || from.latitude,
      coordinate(longitude) || from.longitude,
      from.latitude,
      from.longitude,
    );
  };

  return {
    clockIn: distance(record.start_latitude, record.start_longitude, record.start_reference),
    clockOut: distance(record.end_latitude, record.end_longitude, record.end_reference || record.start_reference),
  };
};
