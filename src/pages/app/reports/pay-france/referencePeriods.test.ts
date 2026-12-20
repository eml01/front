import { openingReferencePeriods, recordedOpening, referencePeriodChoices } from './referencePeriods';

test('a solde de départ belongs to the takeover period or the one before it', () => {
    // Cap développement: acquisition runs June to May, tracking started on 01/06/2026. N-1 holds
    // the balance the last bulletin handed over; N holds the months of the period under way that
    // precede the cutover, which the report never accrues.
    expect(openingReferencePeriods({ reference_month: 6, start_date: '2026-06-01' })).toEqual([
        { value: '2025-06-01', label: 'Du 01/06/2025 au 31/05/2026 (N-1)' },
        { value: '2026-06-01', label: 'Du 01/06/2026 au 31/05/2027 (N)' },
    ]);
});

test('the period under way is the one running on the takeover date, not the calendar year', () => {
    // Started in March, before June: the running acquisition period opened the previous June.
    expect(openingReferencePeriods({ reference_month: 6, start_date: '2026-03-10' }).map((p) => p.value)).toEqual([
        '2024-06-01',
        '2025-06-01',
    ]);
});

test('a January reference month keeps calendar years', () => {
    expect(openingReferencePeriods({ reference_month: 1, start_date: '2026-07-01' })).toEqual([
        { value: '2025-01-01', label: 'Du 01/01/2025 au 31/12/2025 (N-1)' },
        { value: '2026-01-01', label: 'Du 01/01/2026 au 31/12/2026 (N)' },
    ]);
});

test('offers nothing while the establishment has no leave policy', () => {
    expect(openingReferencePeriods(null)).toEqual([]);
    expect(referencePeriodChoices(null)).toEqual([]);
    expect(referencePeriodChoices({ reference_month: 6 })).toEqual([]);
});

describe('what the period field offers', () => {
    const policy = { reference_month: 6, start_date: '2026-06-01' };

    test('those two periods, and nothing beyond them', () => {
        expect(referencePeriodChoices(policy).map((choice) => choice.value)).toEqual(['2025-06-01', '2026-06-01']);
        expect(referencePeriodChoices(policy, []).map((choice) => choice.value)).toEqual(['2025-06-01', '2026-06-01']);
    });

    test('plus any balance entered before that rule, so it can still be taken back', () => {
        // Three periods used to be offered and all three accepted a figure. Those extras are
        // listed, marked for removal, rather than left on a screen that no longer reaches them.
        const manual = [
            { source: 'opening:acquired', quantity: 12, reference_start: '2026-06-01', reason: 'Période en cours' },
            { source: 'opening:acquired', quantity: 4, reference_start: '2024-06-01', reason: 'Trop ancienne' },
        ];
        expect(referencePeriodChoices(policy, manual)).toEqual([
            { value: '2025-06-01', label: 'Du 01/06/2025 au 31/05/2026 (N-1)' },
            { value: '2026-06-01', label: 'Du 01/06/2026 au 31/05/2027 (N)' },
            { value: '2024-06-01', label: 'Du 01/06/2024 au 31/05/2025 (à retirer)' },
        ]);
    });

    test('a movement typed against the planning is not a solde de départ', () => {
        const manual = [{ source: 'request:rattrapage', quantity: -2, reference_start: '2023-06-01', reason: 'Oubli' }];
        expect(referencePeriodChoices(policy, manual).map((choice) => choice.value)).toEqual(['2025-06-01', '2026-06-01']);
    });

    test('nor is one already brought back to zero', () => {
        const manual = [
            { source: 'opening:acquired', quantity: 12, reference_start: '2023-06-01', reason: 'Saisi' },
            { source: 'opening:acquired', quantity: -12, reference_start: '2023-06-01', reason: 'Retiré' },
        ];
        expect(referencePeriodChoices(policy, manual).map((choice) => choice.value)).toEqual(['2025-06-01', '2026-06-01']);
    });
});

describe('the opening balance already recorded', () => {
    const rows = (...entries: any[]) => entries;

    test('sums a source, so a correction reads as the figure it left behind', () => {
        // The ledger appends rather than rewrites: 12 entered, then corrected to 8, is a +12 and
        // a -4. What somebody entered is the total, and that is what the screen shows back.
        const manual = rows(
            { source: 'opening:acquired', quantity: 12, reference_start: '2025-06-01', reason: 'Bulletin de mai' },
            { source: 'opening:acquired', quantity: -4, reference_start: '2025-06-01', reason: 'Erreur de saisie' },
            { source: 'opening:taken', quantity: -2, reference_start: '2025-06-01', reason: 'Bulletin de mai' },
        );
        expect(recordedOpening(manual, '2025-06-01')).toEqual({ acquired: 8, taken: 2, reason: 'Bulletin de mai' });
    });

    test('a period with no days already taken reports plain zero, never minus zero', () => {
        const manual = rows({ source: 'opening:acquired', quantity: 10, reference_start: '2024-06-01', reason: 'test' });
        expect(Object.is(recordedOpening(manual, '2024-06-01')?.taken, 0)).toBe(true);
    });

    test('a balance brought back to zero counts as none, which is how it is taken back', () => {
        const manual = rows(
            { source: 'opening:acquired', quantity: 12, reference_start: '2025-06-01', reason: 'Bulletin' },
            { source: 'opening:acquired', quantity: -12, reference_start: '2025-06-01', reason: 'Supprimé' },
        );
        expect(recordedOpening(manual, '2025-06-01')).toBeNull();
    });

    test('keeps each period apart, and ignores movements typed against the planning', () => {
        const manual = rows(
            { source: 'opening:acquired', quantity: 12, reference_start: '2025-06-01', reason: 'N-1' },
            { source: 'request:rattrapage', quantity: -2, reference_start: '2025-06-01', reason: 'Jour oublié' },
        );
        expect(recordedOpening(manual, '2026-06-01')).toBeNull();
        expect(recordedOpening(manual, '2025-06-01')?.acquired).toBe(12);
        expect(recordedOpening(undefined, '2025-06-01')).toBeNull();
    });
});
