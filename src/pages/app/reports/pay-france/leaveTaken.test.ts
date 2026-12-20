import { describeTaken, takenBreakdown } from './leaveTaken';

const opening = (acquired: number, taken: number, start = '2025-06-01') => [
    { source: 'opening:acquired', kind: 'opening', quantity: acquired, reference_start: start, effective_date: '2026-06-01' },
    { source: 'opening:taken', kind: 'consumption', quantity: -taken, reference_start: start, effective_date: '2026-06-01' },
];

test('a N-1 emptied by the planning says so, instead of reading as a solde saved wrong', () => {
    // BUG-4975: the solde de départ was 25 acquis, 0 pris. Leave approved in the planning since
    // the takeover is charged to N-1 first, so the counter read 25 acquis, 25 pris.
    const breakdown = takenBreakdown(25, opening(25, 0), '2025-06-01', '2026-09-24');
    expect(breakdown).toEqual({ payslip: 0, planning: 25, byHand: 0 });
    expect(describeTaken(breakdown)).toBe('25 posés au planning');
});

test('the days already taken on the payslip are told apart from the ones taken since', () => {
    const breakdown = takenBreakdown(10, opening(25, 4), '2025-06-01', '2026-09-24');
    expect(breakdown).toEqual({ payslip: 4, planning: 6, byHand: 0 });
    expect(describeTaken(breakdown)).toBe('6 posés au planning · 4 repris du bulletin');
});

test('a day deducted by hand is its own share', () => {
    const manual = [
        ...opening(25, 0),
        { source: 'request:rattrapage', kind: 'consumption', quantity: -2, reference_start: '2025-06-01', effective_date: '2026-07-10' },
    ];
    expect(takenBreakdown(7, manual, '2025-06-01', '2026-09-24')).toEqual({ payslip: 0, planning: 5, byHand: 2 });
});

test('a movement dated after the reading is reserved, not taken', () => {
    const manual = [{ source: 'request:ete', kind: 'consumption', quantity: -3, reference_start: '2025-06-01', effective_date: '2026-10-05' }];
    expect(takenBreakdown(0, manual, '2025-06-01', '2026-09-24').byHand).toBe(0);
});

test('each period keeps its own figures', () => {
    const manual = [...opening(25, 4, '2025-06-01'), ...opening(3, 1, '2026-06-01')];
    expect(takenBreakdown(1, manual, '2026-06-01', '2026-09-24')).toEqual({ payslip: 1, planning: 0, byHand: 0 });
});

test('nothing taken says nothing, and there is one zero', () => {
    const breakdown = takenBreakdown(0, undefined, '2025-06-01', '2026-09-24');
    expect(describeTaken(breakdown)).toBeNull();
    expect(Object.is(breakdown.payslip, 0)).toBe(true);
    expect(Object.is(breakdown.byHand, 0)).toBe(true);
});
