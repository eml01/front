import React from 'react';
import { act } from 'react-dom/test-utils';
import { fireEvent, render, screen } from '@testing-library/react';
import AppContext from '@/pages/app/context';
import * as api from '../api';
import LeaveOpeningBalance from './LeaveOpeningBalance';

jest.mock('../api', () => ({ fetchLeavePolicy: jest.fn(), saveLeaveOpening: jest.fn() }));

const tracked = { tracked: true, unit: 'ouvrables', balance: { available: 7.5 } };

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: { reference_month: 6, start_date: '2026-06-01' } } });
});

const mount = async (balance: any) => {
    let view: any;
    await act(async () => {
        view = render(
            <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
                <LeaveOpeningBalance recordId="7" balance={balance} />
            </AppContext.Provider>
        );
    });

    return view;
};

test('shows the days the ledger holds, and offers the one entry left to make', async () => {
    await mount(tracked);
    // In days: the allotment it replaces was in the establishment's unit, hours on most of them.
    expect(screen.getByText(/7,5 jours ouvrables/)).toBeTruthy();
    expect(screen.getByText('Solde de départ')).toBeTruthy();
});

test('the entry names the payslip to copy and the period it belongs to', async () => {
    await mount(tracked);
    await act(async () => {
        fireEvent.click(screen.getByText('Solde de départ'));
    });
    expect(screen.getByText(/avant le 01\/06\/2026/)).toBeTruthy();
    expect(screen.getByText('Période d’acquisition concernée')).toBeTruthy();
    expect(screen.getByText('Déjà pris')).toBeTruthy();
    // N-1 by default, the period under way available: those two carry a figure the report cannot
    // recompute, and nothing beyond them does.
    expect(screen.getByText('Du 01/06/2025 au 31/05/2026 (N-1)')).toBeTruthy();
});

test('says when a solde de départ was already entered by hand', async () => {
    await mount({ ...tracked, balance: { ...tracked.balance, manual: [{ kind: 'opening', quantity: 12, effective_date: '2026-06-01', reference_start: '2025-06-01' }] } });
    expect(screen.getByText('Un solde a été saisi à la main')).toBeTruthy();
});

test('says nothing of the sort while nobody has entered one', async () => {
    await mount(tracked);
    expect(screen.queryByText('Un solde a été saisi à la main')).toBeNull();
});

const withOpening = {
    ...tracked,
    balance: {
        ...tracked.balance,
        manual: [
            { source: 'opening:acquired', kind: 'opening', quantity: 12, effective_date: '2026-06-01', reference_start: '2025-06-01', reason: 'Bulletin de mai 2026' },
            { source: 'opening:taken', kind: 'consumption', quantity: -2, effective_date: '2026-06-01', reference_start: '2025-06-01', reason: 'Bulletin de mai 2026' },
        ],
    },
};

test('reopens on what was entered, so a balance is corrected rather than guessed again', async () => {
    await mount(withOpening);
    await act(async () => {
        fireEvent.click(screen.getByText('Solde de départ'));
    });
    expect(screen.getByDisplayValue('12')).toBeTruthy();
    expect(screen.getByDisplayValue('2')).toBeTruthy();
    expect(screen.getByDisplayValue('Bulletin de mai 2026')).toBeTruthy();
});

test('offers to take back a balance that exists', async () => {
    await mount(withOpening);
    await act(async () => {
        fireEvent.click(screen.getByText('Solde de départ'));
    });
    expect(screen.getByText('Supprimer')).toBeTruthy();
});

test('offers nothing to take back while no balance was entered', async () => {
    await mount(tracked);
    await act(async () => {
        fireEvent.click(screen.getByText('Solde de départ'));
    });
    expect(screen.queryByText('Supprimer')).toBeNull();
});

test('taking it back writes zeros rather than erasing the history', async () => {
    (api.saveLeaveOpening as jest.Mock).mockResolvedValue({ data: { saved: true } });
    await mount(withOpening);
    await act(async () => {
        fireEvent.click(screen.getByText('Solde de départ'));
    });
    await act(async () => {
        fireEvent.click(screen.getByText('Supprimer'));
    });
    // The second one is the confirmation: taking a balance back is not a stray click.
    await act(async () => {
        const buttons = screen.getAllByText('Supprimer');
        fireEvent.click(buttons[buttons.length - 1]);
    });
    expect(api.saveLeaveOpening).toHaveBeenCalledWith('42', 7, expect.objectContaining({ reference_start: '2025-06-01', acquired: 0, taken: 0 }));
});

test('a balance entered on another period before that rule can still be taken back', async () => {
    // Three periods used to be offered and all three accepted a figure. What that produced must
    // stay reachable: the field lists the extra, marked for removal, and the server accepts
    // nothing but zeros on it.
    await mount({
        ...tracked,
        balance: {
            ...tracked.balance,
            manual: [{ source: 'opening:acquired', kind: 'opening', quantity: 9, effective_date: '2026-06-01', reference_start: '2024-06-01', reason: 'Trop ancienne' }],
        },
    });
    await act(async () => {
        fireEvent.click(screen.getByText('Solde de départ'));
    });
    expect(screen.getByText('Du 01/06/2024 au 31/05/2025 (à retirer)')).toBeTruthy();
    expect(screen.getByText('Supprimer')).toBeTruthy();
});

test('nothing to enter while the leave policy has not loaded', async () => {
    // No policy, no acquisition period, so the dialog would open on a settled field with nothing
    // in it and refuse to save.
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: null } });
    await mount(tracked);
    expect(screen.getByText('Solde de départ').closest('button')?.disabled).toBe(true);
});

test('shows nothing where the establishment does not track its leave', async () => {
    const { container } = await mount({ tracked: false });
    expect(container.innerHTML).toBe('');
    // Nor is the policy fetched: there is none.
    expect(api.fetchLeavePolicy).not.toHaveBeenCalled();
});

test('shows nothing without a ledger at all', async () => {
    const { container } = await mount(undefined);
    expect(container.innerHTML).toBe('');
});
