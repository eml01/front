import React from 'react';
import { act } from 'react-dom/test-utils';
import { fireEvent, render, screen } from '@testing-library/react';
import ManualEntriesFlag from './ManualEntriesFlag';

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
});

test('says nothing where nothing was written by hand', () => {
    expect(render(<ManualEntriesFlag entries={[]} />).container.innerHTML).toBe('');
    expect(render(<ManualEntriesFlag />).container.innerHTML).toBe('');
});

test('names the opening balance, its period and the reason given', async () => {
    render(
        <ManualEntriesFlag
            label="Un solde a été saisi à la main"
            entries={[{ kind: 'opening', quantity: 12, effective_date: '2026-06-01', reference_start: '2025-06-01', reason: 'Repris du bulletin de mai 2026' }]}
        />
    );
    expect(screen.getByText('Un solde a été saisi à la main')).toBeTruthy();
    await act(async () => {
        fireEvent.mouseOver(screen.getByText('Un solde a été saisi à la main'));
    });
    // A counter somebody corrected must not read like one the calculation produced: the reader
    // needs the figure, the period it belongs to and what it was taken from.
    expect(await screen.findByText(/Solde de départ \(période du 01\/06\/2025\) : 12 j acquis le 01\/06\/2026 — Repris du bulletin de mai 2026/)).toBeTruthy();
});

test('tells days added apart from days removed', async () => {
    render(<ManualEntriesFlag label="marque" entries={[{ kind: 'consumption', quantity: -3, effective_date: '2026-07-10', reason: 'Correction' }]} />);
    await act(async () => {
        fireEvent.mouseOver(screen.getByText('marque'));
    });
    expect(await screen.findByText(/3 j retirés du solde le 10\/07\/2026 — Correction/)).toBeTruthy();
});

test('a balance taken back leaves the tooltip, instead of being listed twice', async () => {
    // The ledger corrects by appending, so a deleted solde de départ is a +10 and a -10. Both
    // were printed, and since the figure is shown as an absolute value the reader saw the same
    // line twice for a period they had just emptied.
    const { container } = render(
        <ManualEntriesFlag
            label="marque"
            entries={[
                { source: 'opening:acquired', kind: 'opening', quantity: 10, effective_date: '2026-06-01', reference_start: '2024-06-01', reason: 'Test' },
                { source: 'opening:acquired', kind: 'opening', quantity: -10, effective_date: '2026-06-02', reference_start: '2024-06-01', reason: 'Supprimé' },
                { source: 'opening:taken', kind: 'consumption', quantity: -5, effective_date: '2026-06-01', reference_start: '2024-06-01', reason: 'Test' },
                { source: 'opening:taken', kind: 'consumption', quantity: 5, effective_date: '2026-06-02', reference_start: '2024-06-01', reason: 'Supprimé' },
            ]}
        />
    );
    expect(container.innerHTML).toBe('');
});

test('a corrected balance reads as the figure it left behind, once', async () => {
    render(
        <ManualEntriesFlag
            label="marque"
            entries={[
                { source: 'opening:acquired', kind: 'opening', quantity: 12, effective_date: '2026-06-01', reference_start: '2025-06-01', reason: 'Bulletin de mai' },
                { source: 'opening:acquired', kind: 'opening', quantity: -4, effective_date: '2026-06-05', reference_start: '2025-06-01', reason: 'Erreur de saisie' },
            ]}
        />
    );
    await act(async () => {
        fireEvent.mouseOver(screen.getByText('marque'));
    });
    // Eight, not twelve and four, and dated by the correction rather than by what it corrects.
    expect(await screen.findByText(/Solde de départ \(période du 01\/06\/2025\) : 8 j acquis le 05\/06\/2026 — Erreur de saisie/)).toBeTruthy();
    expect(screen.queryByText(/12 j acquis/)).toBeNull();
});

test('a leave that moved from a reservation to a consumption does not net itself away', async () => {
    render(
        <ManualEntriesFlag
            label="marque"
            entries={[
                { source: 'request:88', kind: 'reservation', quantity: -2, effective_date: '2026-06-01', reference_start: '2025-06-01', reason: 'Réservé' },
                { source: 'request:88', kind: 'reservation', quantity: 2, effective_date: '2026-07-01', reference_start: '2025-06-01', reason: 'Pris' },
                { source: 'request:88', kind: 'consumption', quantity: -2, effective_date: '2026-07-01', reference_start: '2025-06-01', reason: 'Pris' },
            ]}
        />
    );
    await act(async () => {
        fireEvent.mouseOver(screen.getByText('marque'));
    });
    expect(await screen.findByText(/2 j retirés du solde le 01\/07\/2026 — Pris/)).toBeTruthy();
    expect(screen.queryByText(/2 j réservés/)).toBeNull();
});
