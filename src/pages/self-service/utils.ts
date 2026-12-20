import { formatPhoneE164 } from '@/utils';
import { SelfServiceFormValues, SelfServiceSubmitPayload } from './types';

export const isValidIban = (iban: string): boolean => {
  const normalized = iban.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(normalized)) {
    return false;
  }
  const rearranged = normalized.slice(4) + normalized.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, (letter) => String(letter.charCodeAt(0) - 55));
  let remainder = 0;
  for (let i = 0; i < digits.length; i += 7) {
    remainder = Number(`${remainder}${digits.substr(i, 7)}`) % 97;
  }
  return remainder === 1;
};

export const getBirthDateFromNationalNumber = (value: string): string | null => {
  const digits = value.replace(/[^0-9]/g, '');
  if (digits.length !== 11 || !isValidBelgianNationalNumber(digits)) {
    return null;
  }
  const base = Number(digits.slice(0, 9));
  const checksum = Number(digits.slice(9));
  const century = 97 - (base % 97) === checksum ? 1900 : 2000;
  const year = century + Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const day = Number(digits.slice(4, 6));
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  return `${year}-${`0${month}`.slice(-2)}-${`0${day}`.slice(-2)}`;
};

export const isValidBelgianNationalNumber = (value: string): boolean => {
  const digits = value.replace(/[^0-9]/g, '');
  if (digits.length !== 11) {
    return false;
  }
  const base = Number(digits.slice(0, 9));
  const checksum = Number(digits.slice(9));
  const bornBefore2000 = 97 - (base % 97) === checksum;
  const bornAfter2000 = 97 - (Number(`2${digits.slice(0, 9)}`) % 97) === checksum;
  return bornBefore2000 || bornAfter2000;
};

export const buildSelfServicePayload = (values: SelfServiceFormValues): SelfServiceSubmitPayload => {
  const payload: SelfServiceSubmitPayload = {
    firstName: (values.firstName || '').trim(),
    lastName: (values.lastName || '').trim(),
    phone: formatPhoneE164(values.phone || ''),
  };

  const email = (values.email || '').trim();
  if (email) {
    payload.email = email;
  }

  if (values.nationality) {
    payload.nationality = values.nationality;
  }

  const iban = (values.iban || '').replace(/\s+/g, '').toUpperCase();
  if (iban) {
    payload.iban = iban;
  }

  const nationalNumber = (values.nationalNumber || '').trim();
  if (nationalNumber) {
    payload.nationalNumber = nationalNumber;
  }

  if (values.birthCountry) {
    payload.birthCountry = values.birthCountry;
  }

  const birthPlace = (values.birthPlace || '').trim();
  if (birthPlace) {
    payload.birthPlace = birthPlace;
  }

  if (values.birthDate) {
    payload.birthDate = values.birthDate.format('YYYY-MM-DD');
  }

  if (values.gender) {
    payload.gender = values.gender;
  }

  return payload;
};
