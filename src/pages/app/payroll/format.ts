import moment, { Moment } from 'moment-timezone';
import { useState } from 'react';

/**
 * Formats de la section Paie : format europeen partout, chiffres tabulaires,
 * et basculement decimal (7,60) / horaire (7:36) demande sur la balance.
 */
export type HoursFormat = 'decimal' | 'clock';

/** 7.6 -> "7,60" en decimal, "7:36" en horaire. */
export const formatHours = (value: number, format: HoursFormat = 'decimal'): string => {
  if (format === 'clock') {
    const sign = value < 0 ? '-' : '';
    const absolute = Math.abs(value);
    const hours = Math.floor(absolute);
    const minutes = Math.round((absolute - hours) * 60);
    if (minutes === 60) {
      return `${sign}${hours + 1}:00`;
    }
    return `${sign}${hours}:${String(minutes).padStart(2, '0')}`;
  }
  return value.toFixed(2).replace('.', ',');
};

/** Comme formatHours mais avec le signe explicite : les soldes se lisent au signe. */
export const formatSignedHours = (value: number, format: HoursFormat = 'decimal'): string => {
  const formatted = formatHours(value, format);
  return value > 0 ? `+${formatted}` : formatted;
};

/** 1284 -> "1 284" (espace fine insecable, format europeen). */
export const formatCount = (value: number): string => value.toLocaleString('fr-BE').replace(/ | /g, ' ');

/**
 * Un horodatage renvoye par l'API est en UTC, alors que moment est fixe sur UTC
 * dans toute l'appli : sans fuseau explicite, une validation de 12:18 s'afficherait
 * 10:18. On la lit donc dans le fuseau du departement.
 */
export const inZone = (value: string, timezone?: string | null): Moment =>
  moment.utc(value).tz(timezone || 'Europe/Brussels');

/**
 * "04/08/2026 12:18". Sans preposition : celle-ci depend de la langue, donc elle
 * vient de la cle qui accueille l'horodatage, pas d'ici.
 */
export const formatStamp = (value: string, timezone?: string | null): string => {
  const local = inZone(value, timezone);

  return `${local.format('DD/MM/YYYY')} ${local.format('HH:mm')}`;
};

/** "04/08/2026" : le jour aussi depend du fuseau, une nuit peut basculer. */
export const formatStampDay = (value: string, timezone?: string | null): string =>
  inZone(value, timezone).format('DD/MM/YYYY');

/** Une valeur vide se lit "—", jamais 0,00, pour ne pas faire croire a une saisie. */
export const EMPTY = '—';

const HOURS_FORMAT_KEY = 'payroll.hoursFormat';

/**
 * Le choix decimal / horaire est une preference de lecture : elle survit au
 * rechargement et suit la personne d'un ecran de paie a l'autre, plutot que de
 * revenir au decimal a chaque visite.
 */
export const useHoursFormat = (): [HoursFormat, (format: HoursFormat) => void] => {
  const [format, setFormat] = useState<HoursFormat>(() =>
    localStorage.getItem(HOURS_FORMAT_KEY) === 'clock' ? 'clock' : 'decimal',
  );

  const persist = (next: HoursFormat) => {
    setFormat(next);
    localStorage.setItem(HOURS_FORMAT_KEY, next);
  };

  return [format, persist];
};
