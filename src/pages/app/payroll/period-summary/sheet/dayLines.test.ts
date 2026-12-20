import { dayLines } from './dayLines';

const entry = (shiftType: string, startTime: string, endTime: string, extra = {}) => ({
  shiftType,
  startTime,
  endTime,
  worktime: 240,
  pause_paid: null,
  pause_unpaid: null,
  absence: false,
  ...extra,
});

describe('dayLines', () => {
  it('lists a view’s shifts per day in start order, absences and the other view left out', () => {
    const lines = dayLines(
      {
        '2026-09-01': [
          entry('PLANNED', '13:00:00', '17:30:00', { pause_unpaid: '30' }),
          entry('PLANNED', '08:00:00', '12:00:00', { pause_paid: 15 }),
          entry('CLOCKIN', '07:58:00', '12:01:00'),
          entry('PLANNED', '08:00:00', '16:00:00', { absence: true }),
        ],
      },
      'PLANNED',
    );

    expect(lines).toEqual({
      '2026-09-01': [
        { start: '08:00', end: '12:00', span: 4, hours: 4, pausePaid: 15, pauseUnpaid: 0 },
        { start: '13:00', end: '17:30', span: 4.5, hours: 4, pausePaid: 0, pauseUnpaid: 30 },
      ],
    });
  });

  it('runs a span past midnight and reads a legacy empty answer as no lines', () => {
    expect(
      dayLines(
        { '2026-10-02': [entry('PLANNED', '19:00:00', '01:00:00', { worktime: '300', pause_unpaid: 60 })] },
        'PLANNED',
      ),
    ).toEqual({ '2026-10-02': [{ start: '19:00', end: '01:00', span: 6, hours: 5, pausePaid: 0, pauseUnpaid: 60 }] });
    expect(dayLines([] as any, 'CLOCKIN')).toEqual({});
    expect(dayLines(undefined, 'CLOCKIN')).toEqual({});
  });
});
