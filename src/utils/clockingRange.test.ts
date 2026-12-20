import { clockingDistancesInKm } from './clockingRange';

// The office, and a site 3 km from it where people clock by scanning its code.
const office = { lat: '50.8466', lng: '4.4026' };
const site = { id: 7, name: 'Site Nord', latitude: 50.8275, longitude: 4.3725 };
const atTheSite = { latitude: '50.8276', longitude: '4.3727' };

describe('clocking distances', () => {
  it('measures a clocking with no place scanned to the department', () => {
    const { clockIn, clockOut } = clockingDistancesInKm(
      { start_latitude: atTheSite.latitude, start_longitude: atTheSite.longitude },
      office,
    );

    expect(clockIn).toBeCloseTo(2.98, 1);
    // no exit position recorded: not held against it
    expect(clockOut).toBe(0);
  });

  // BUG-5306: every clocking at the site was flagged as outside the range.
  it('measures a clocking made by scanning a place to that place', () => {
    const { clockIn, clockOut } = clockingDistancesInKm(
      {
        start_latitude: atTheSite.latitude,
        start_longitude: atTheSite.longitude,
        end_latitude: atTheSite.latitude,
        end_longitude: atTheSite.longitude,
        start_reference: site,
        end_reference: site,
      },
      office,
    );

    expect(clockIn).toBeLessThan(0.05);
    expect(clockOut).toBeLessThan(0.05);
  });

  it('measures an exit scanned nowhere to the place of the entry', () => {
    const { clockOut } = clockingDistancesInKm(
      {
        start_reference: site,
        end_latitude: '50.8466',
        end_longitude: '4.4026',
      },
      office,
    );

    expect(clockOut).toBeCloseTo(3.0, 1);
  });
});
