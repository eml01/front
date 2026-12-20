import moment from 'moment';
import 'moment-timezone';
import { describeRefusedShifts } from './refused';

describe('describeRefusedShifts', () => {
  beforeAll(() => {
    moment.locale('en');
    moment.tz.setDefault('UTC');
  });

  afterAll(() => {
    moment.tz.setDefault();
  });

  const shifts = [
    {
      shyftId: '12',
      user: { displayName: 'Doe John' },
      start: moment.utc('2026-11-20 11:00').unix(),
      end: moment.utc('2026-11-20 12:30').unix(),
    },
  ];

  it('names the shift the batch could not declare, with the reason', () => {
    expect(
      describeRefusedShifts([{ shyftId: '12', errors: ['The dimona should span at least 2 hours.'] }], shifts),
    ).toEqual(['Doe John · 11/20/2026 11:00–12:30: The dimona should span at least 2 hours.']);
  });

  it('falls back to the shift id when the shift is no longer listed', () => {
    expect(describeRefusedShifts([{ shyftId: '99', errors: ['Refused.', 'Twice.'] }], shifts)).toEqual([
      '#99: Refused. Twice.',
    ]);
  });
});
