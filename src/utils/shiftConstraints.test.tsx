import Constraints from '@/pages/app/components/Constraints';
import { Constraint } from '@/types/constraint.model';
import { render } from '@testing-library/react';
import i18next from 'i18next';
import React from 'react';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { buildConstraintMessage } from './shiftConstraints';

const i18n = i18next.createInstance();
i18n.use(initReactI18next).init({
  lng: 'en',
  initImmediate: false,
  interpolation: { escapeValue: false },
  resources: {
    en: {
      translation: {
        SCHEDULE: { CONSTRAINTS: { MAX_WORK_DAY: 'Exceeding the maximum daily hours of {{constraint}} h. (+ {{infos}} h.)' } },
      },
    },
  },
});
const t = i18n.t.bind(i18n);

// BUG-5135: the v4 API's student limit, whose title the catalog does not know
const studentDay: Constraint = {
  type: 'constraint',
  title: 'DIMONA_MAX_HOURS_DAY',
  code: 'dimona.max_hours_day',
  hardFail: true,
  details: { constraint: 11, total: 12, infos: 1, format: 'hours' },
  message:
    'A student (STU) may be declared for at most 11 hours a day; this day comes to 12 hours. Shorten the shifts of this day, or move some of them to another day.',
};

test('a rule the catalog knows reads its own sentence', () => {
  const maxDay: Constraint = { ...studentDay, title: 'MAX_WORK_DAY', details: { constraint: 9, infos: 1 } };

  expect(buildConstraintMessage(maxDay, t)).toBe('Exceeding the maximum daily hours of 9 h. (+ 1 h.)');
});

test('a rule the catalog does not know reads the API sentence, not its raw title', () => {
  expect(buildConstraintMessage(studentDay, t)).toBe(studentDay.message);
});

test('without a sentence from the API, the title is still shown', () => {
  expect(buildConstraintMessage({ ...studentDay, message: undefined }, t)).toBe('DIMONA_MAX_HOURS_DAY');
});

test('the legal constraints modal reads the API sentence', () => {
  const { container } = render(
    <I18nextProvider i18n={i18n}>
      <Constraints message={[studentDay]} />
    </I18nextProvider>,
  );

  expect(container.textContent).toBe(studentDay.message);
});
