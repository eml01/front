import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen } from '@testing-library/react';
import AppContext from '@/pages/app/context';
import * as api from './api';
import { useFrenchLeaveLedger } from './useFrenchLeaveLedger';

jest.mock('./api', () => ({ fetchEmployeeLeaveBalance: jest.fn() }));

const tracked = { tracked: true, unit: 'ouvrables', balance: { available: 10 } };

const Probe: React.FC = () => {
    const { french, loading, tracked: owns } = useFrenchLeaveLedger('7');

    return <span data-testid="state">{`${french}|${loading}|${owns}`}</span>;
};

const mount = async (country: string) => {
    await act(async () => {
        render(
            <AppContext.Provider value={{ state: { activeDepartmentId: '42', activeDepartment: { countryCode: country } } } as any}>
                <Probe />
            </AppContext.Provider>
        );
    });

    return screen.getByTestId('state').textContent;
};

beforeEach(() => jest.clearAllMocks());

test('a French establishment that tracks its leave hands the rights to the ledger', async () => {
    (api.fetchEmployeeLeaveBalance as jest.Mock).mockResolvedValue({ data: tracked });
    expect(await mount('FR')).toBe('true|false|true');
});

test('a French establishment that tracks nothing keeps its ordinary counters', async () => {
    (api.fetchEmployeeLeaveBalance as jest.Mock).mockResolvedValue({ data: { tracked: false } });
    expect(await mount('FR')).toBe('true|false|false');
});

test('outside France nothing is asked and nothing is taken over', async () => {
    (api.fetchEmployeeLeaveBalance as jest.Mock).mockResolvedValue({ data: tracked });
    expect(await mount('BE')).toBe('false|false|false');
    expect(api.fetchEmployeeLeaveBalance).not.toHaveBeenCalled();
});

test('the profile keeps its counters when the payroll module cannot answer', async () => {
    (api.fetchEmployeeLeaveBalance as jest.Mock).mockRejectedValue(new Error('403'));
    // Hiding the only counters on the page because a call failed would leave the profile empty.
    expect(await mount('FR')).toBe('true|false|false');
});
