import moment from 'moment';
import { buildSheetModel, formatSheetValue } from './model';

const date = '2026-10-17';
const build = (ruleType: string, viewMode = 'SHIFT') => {
  const sheet: any = {
    PARAMS: { type: viewMode, range: { start: moment(date).unix(), end: moment(date).unix() } },
    PLANNED: { '1101': { [date]: { value: 9.5 } } },
    CLOCKIN: { '1101': { [date]: { value: 9.5 } } },
    RULES: {
      PLANNED: { '1483': { [date]: { value: 3.5, type: ruleType } } },
      CLOCKIN: { '1483': { [date]: { value: 3.5, type: ruleType } } },
    },
    CODES: [{ id: '1101', name: 'Ordinary' }, { id: '1483', name: 'Night' }],
    TIMESHEETS: {},
  };
  const model = buildSheetModel({ sheet, monthKey: '2026-10', result: {}, clockingEnabled: true, contractHours: null, t: ((key: string) => key) as any });
  return { model, sheet };
};

test.each(['SHIFT', 'CLOCKING'])('the prestations rows keep the raw planned and clocked hours after a deduction (%s)', (viewMode) => {
  const { model, sheet } = build('deducted', viewMode);
  expect(model.sections[0].rows.map((row) => row.values[date])).toEqual([9.5, 9.5]);
  expect(model.sections[1].rows[0].values[date]).toBe(3.5);
  expect(model.totals.planned).toBe(9.5);
  expect(model.totals.clocked).toBe(9.5);
  expect(sheet.PLANNED['1101'][date].value).toBe(9.5);
});

test.each(['added', 'replaced'])('the prestations rows keep the raw planned hours whatever the rule does (%s)', (ruleType) => {
  expect(build(ruleType).model.sections[0].rows[0].values[date]).toBe(9.5);
});

 test('allowance quantities remain separate from hours and are displayed as units', () => {
  const { sheet } = build('added');
  sheet.RULES.PLANNED['1483'][date] = { value: 2, type: 'added', unit: 'quantity' };
  sheet.TIMESHEETS = { '1101': { [date]: { value: 9.5 } }, '1483': { [date]: { value: 2, unit: 'quantity' } } };
  const model = buildSheetModel({ sheet, monthKey: '2026-10', result: sheet.TIMESHEETS, clockingEnabled: true, contractHours: null, t: ((key: string) => key) as any });
  expect(model.totals.sent).toBe(9.5);
  expect(model.sentByDate[date]).toBe(9.5);
  const allowance = model.sections.find((s) => s.key === 'sent')!.rows.find((r) => r.code === '1483')!;
  expect(allowance.unit).toBe('quantity');
  expect(allowance.editable).toBe(false);
  expect(formatSheetValue(2, 'clock', allowance.unit)).toBe('2');
  expect(formatSheetValue(2, 'decimal', allowance.unit)).toBe('2');
  expect(formatSheetValue(9.5, 'clock')).toBe('09:30');
});
