import { payrollWorkingMonth } from './usePayrollMonth';

/**
 * Le mois de travail de la paie bascule le 15. Les dates sont posées en heure locale, comme
 * `payrollWorkingMonth` les lit : le 15 à 00h30 à Bruxelles est le 14 en UTC, et c'est
 * précisément ce que la fonction ne doit pas suivre.
 */
const at = (year: number, month: number, day: number, hour = 12): void => {
  jest.setSystemTime(new Date(year, month - 1, day, hour));
};

describe('payrollWorkingMonth', () => {
  beforeAll(() => jest.useFakeTimers('modern' as never));

  afterAll(() => jest.useRealTimers());

  it('reste sur le mois écoulé jusqu’au 14', () => {
    at(2026, 8, 1);
    expect(payrollWorkingMonth()).toBe('2026-07');

    at(2026, 8, 14, 23);
    expect(payrollWorkingMonth()).toBe('2026-07');
  });

  it('passe au mois courant à partir du 15', () => {
    at(2026, 8, 15, 0);
    expect(payrollWorkingMonth()).toBe('2026-08');

    at(2026, 8, 31);
    expect(payrollWorkingMonth()).toBe('2026-08');
  });

  it('remonte sur décembre de l’année précédente en début janvier', () => {
    at(2026, 1, 3);
    expect(payrollWorkingMonth()).toBe('2025-12');
  });

  it('reste sur janvier à partir du 15 janvier', () => {
    at(2026, 1, 15);
    expect(payrollWorkingMonth()).toBe('2026-01');
  });

  it('gère un mois court sans déborder', () => {
    at(2026, 3, 14);
    expect(payrollWorkingMonth()).toBe('2026-02');
  });
});
