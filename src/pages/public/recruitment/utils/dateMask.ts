import moment from 'moment';

// Typed date mask shared by every public form date field (DD/MM/YYYY): digits
// only, the slash appears EAGERLY as soon as the day or month is complete
// (22 -> 22/), because mobile numeric keyboards have no slash key; when the
// user is deleting, no slash is re-appended or backspace would fight the mask.
export const formatDateMaskInput = (value: string | undefined, prevValue?: string): string => {
  const digits = (value ?? '').replace(/\D/g, '').slice(0, 8);
  let out = digits.slice(0, 2);
  if (digits.length > 2) out += '/' + digits.slice(2, 4);
  if (digits.length > 4) out += '/' + digits.slice(4, 8);

  const deleting = (prevValue ?? '').length > (value ?? '').length;
  if (!deleting && (digits.length === 2 || digits.length === 4)) out += '/';

  return out;
};

export const parseMaskedDate = (value: string): moment.Moment => moment(value, 'DD/MM/YYYY', true);

export const isCompleteMaskedDate = (value: string): boolean => value.length === 10 && parseMaskedDate(value).isValid();
