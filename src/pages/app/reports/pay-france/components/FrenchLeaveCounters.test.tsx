import React from 'react';
import { render, screen } from '@testing-library/react';
import FrenchLeaveCounters from './FrenchLeaveCounters';

const tracked = {
    tracked: true,
    as_of: '2026-08-15',
    unit: 'ouvrables',
    balance: {
        n1: { acquired: 30, taken: 24, reserved: 0, balance: 6 },
        n: { acquired: 5, taken: 0, reserved: 1, balance: 5 },
        available: 10,
        expired: 0,
    },
    reference_periods: {
        n: { start: '2026-06-01', end: '2027-05-31' },
        n1: { start: '2025-06-01', end: '2026-05-31' },
    },
};

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
});

test('reports the counters in days, with the period each one belongs to', () => {
    render(<FrenchLeaveCounters balance={tracked} />);
    expect(screen.getByText('Congés payés')).toBeTruthy();
    // Days, never hours: an hour counter would take a week off a half timer as twenty hours
    // where a full timer loses thirty five.
    expect(screen.getByText('jours ouvrables')).toBeTruthy();
    expect(screen.getByText(/01\/06\/2025 au 31\/05\/2026/)).toBeTruthy();
    expect(screen.getByText(/01\/06\/2026 au 31\/05\/2027/)).toBeTruthy();
    expect(screen.getByText('10')).toBeTruthy();
});

test('says when a balance was written by hand rather than calculated', () => {
    render(<FrenchLeaveCounters balance={{ ...tracked, balance: { ...tracked.balance, manual: [{ kind: 'opening', quantity: 12, effective_date: '2026-06-01', reference_start: '2025-06-01' }] } }} />);
    expect(screen.getByText('Un solde a été saisi à la main')).toBeTruthy();
});

test('says nothing of the sort when every figure comes from the calculation', () => {
    render(<FrenchLeaveCounters balance={tracked} />);
    expect(screen.queryByText('Un solde a été saisi à la main')).toBeNull();
});

test('shows nothing on an establishment that does not track leave', () => {
    const { container } = render(<FrenchLeaveCounters balance={{ tracked: false }} />);
    expect(container.innerHTML).toBe('');
});

test('shows nothing without a ledger at all', () => {
    // Outside France, and whenever the payroll module could not answer, the caller passes nothing.
    const { container } = render(<FrenchLeaveCounters />);
    expect(container.innerHTML).toBe('');
});

test('says where the days taken come from, so a N-1 emptied by the planning is not read as a solde saved wrong', () => {
    // BUG-4975, the screen as the client and support saw it: a solde de départ of 25 acquis and
    // 0 pris, then the leave approved since the takeover charged to N-1 first.
    render(<FrenchLeaveCounters balance={{
        ...tracked,
        as_of: '2026-09-24',
        balance: {
            ...tracked.balance,
            n1: { acquired: 25, taken: 25, reserved: 0, balance: 0 },
            n: { acquired: 7.5, taken: 4, reserved: 0, balance: 3.5 },
            manual: [
                { source: 'opening:acquired', kind: 'opening', quantity: 25, effective_date: '2026-06-01', reference_start: '2025-06-01' },
                { source: 'opening:taken', kind: 'consumption', quantity: 0, effective_date: '2026-06-01', reference_start: '2025-06-01' },
            ],
        },
    }} />);
    expect(screen.getByText('Pris : 25 posés au planning')).toBeTruthy();
    expect(screen.getByText('Pris : 4 posés au planning')).toBeTruthy();
});

test('tells the payslip days apart from the ones taken since the takeover', () => {
    render(<FrenchLeaveCounters balance={{
        ...tracked,
        balance: {
            ...tracked.balance,
            manual: [{ source: 'opening:taken', kind: 'consumption', quantity: -4, effective_date: '2026-06-01', reference_start: '2025-06-01' }],
        },
    }} />);
    expect(screen.getByText('Pris : 20 posés au planning · 4 repris du bulletin')).toBeTruthy();
});

test('says nothing about a period where nothing was taken', () => {
    render(<FrenchLeaveCounters balance={tracked} />);
    // N-1 has 24 taken, N has none: one line, not two.
    expect(screen.getAllByText(/^Pris : /)).toHaveLength(1);
});
