import { WEEKDAYS } from '@/utils';
import { ComponentCreateTemplate } from '../types';

export const generateEmptyTemplate = (hours: number[]): ComponentCreateTemplate => {
  const details: any = [];
  WEEKDAYS.forEach((d, i) => {
    hours.forEach((h) =>
      details.push({
        id: '',
        hour: h.toString(),
        day_in_week: i + 1,
        value: 0,
      }),
    );
  });

  return {
    name: '',
    section_id: '',
    is_default: false,
    details: details,
  };
};
