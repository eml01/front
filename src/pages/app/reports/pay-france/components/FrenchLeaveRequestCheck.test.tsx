import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen } from '@testing-library/react';
import FrenchLeaveRequestCheck from './FrenchLeaveRequestCheck';
import AppContext from '@/pages/app/context';
import * as api from '../api';

jest.mock('../api', () => ({ fetchLeaveRequestPreview: jest.fn() }));

const covered = {
    tracked: true,
    applies: true,
    as_of: '2026-09-07',
    unit: 'ouvrables',
    days: 6,
    available: 10,
    remaining: 4,
    shortfall: 0,
    resumption: '2026-09-14',
};

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
});

const mount = async (country: string, answer: any = covered) => {
    (api.fetchLeaveRequestPreview as jest.Mock).mockResolvedValue({ data: answer });
    let view: any;
    await act(async () => {
        view = render(
            <AppContext.Provider value={{ state: { activeDepartmentId: '42', activeDepartment: { countryCode: country } } } as any}>
                <FrenchLeaveRequestCheck recordId="7" dayoffTypeId="3" start="2026-09-07" end="2026-09-11" fullDay />
            </AppContext.Provider>
        );
    });

    return view;
};

test('tells the manager what the request costs in days, and what is left', async () => {
    await mount('FR');
    // Days, as L3141-3 counts them: the hours allotment of the HR profile is not the rights.
    expect(screen.getByText(/Cette demande consomme/)).toBeTruthy();
    expect(screen.getAllByText('6').length).toBeGreaterThan(0);
    expect(screen.getAllByText('10').length).toBeGreaterThan(0);
    expect(screen.getAllByText('4').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/jours ouvrables/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Il manque/)).toBeNull();
});

test('names the shortfall when the rights do not cover the request', async () => {
    await mount('FR', { ...covered, available: 2.5, remaining: -3.5, shortfall: 3.5 });
    expect(screen.getByText(/Il manque/)).toBeTruthy();
    expect(screen.getByText(/ne pourra pas être justifiée/)).toBeTruthy();
});

test('says the count can still grow while no return to work is validated', async () => {
    await mount('FR', { ...covered, days: 5, remaining: 5, resumption: null });
    expect(screen.getByText(/Aucune reprise du travail/)).toBeTruthy();
});

test('shows nothing at all outside France', async () => {
    const { container } = await mount('BE');
    expect(container.innerHTML).toBe('');
    // Not even asked for: this is a French establishment's ledger.
    expect(api.fetchLeaveRequestPreview).not.toHaveBeenCalled();
});

test('shows nothing on a French establishment that does not track leave', async () => {
    const { container } = await mount('FR', { tracked: false });
    expect(container.innerHTML).toBe('');
});

test('shows nothing for an absence the establishment does not treat as paid leave', async () => {
    const { container } = await mount('FR', { tracked: true, applies: false });
    expect(container.innerHTML).toBe('');
});

test('a manager can still decide when the payroll module cannot answer', async () => {
    (api.fetchLeaveRequestPreview as jest.Mock).mockRejectedValue(new Error('403'));
    let view: any;
    await act(async () => {
        view = render(
            <AppContext.Provider value={{ state: { activeDepartmentId: '42', activeDepartment: { countryCode: 'FR' } } } as any}>
                <FrenchLeaveRequestCheck recordId="7" dayoffTypeId="3" start="2026-09-07" end="2026-09-11" fullDay />
            </AppContext.Provider>
        );
    });
    expect(view.container.innerHTML).toBe('');
});
