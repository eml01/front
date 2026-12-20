import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen } from '@testing-library/react';
import AppContext from '@/pages/app/context';
import * as payFranceApi from '@/pages/app/reports/pay-france/api';
import Dashboard from '.';

jest.mock('@/pages/app/reports/pay-france/api', () => ({ fetchEmployeeLeaveBalance: jest.fn() }));
jest.mock('./Indicators', () => () => null);
jest.mock('./MonthlyActivity', () => () => null);
jest.mock('./DelayRate', () => () => null);
jest.mock('./WorkRate', () => () => null);
jest.mock('./DayoffRate', () => () => null);
jest.mock('./Leaves', () => () => <div>bloc congés</div>);

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
});

const mount = async (country: string, counterEnabled: boolean, tracked: boolean) => {
    (payFranceApi.fetchEmployeeLeaveBalance as jest.Mock).mockResolvedValue({ data: { tracked } });
    await act(async () => {
        render(
            <AppContext.Provider
                value={
                    {
                        state: {
                            activeDepartmentId: '42',
                            activeDepartment: { countryCode: country },
                            features: { new: [], old: [] },
                            featuresContext: null,
                        },
                    } as any
                }
            >
                <Dashboard user={{ recordId: '7', enable_dayoff_counter: counterEnabled } as any} departmentId="42" />
            </AppContext.Provider>
        );
    });
};

test('the leave card belongs to a French establishment that tracks its congés payés', async () => {
    // `enable_dayoff_counter` is a field of the user's statut and reads "afficher le compteur de
    // jours de congé sur l'application mobile". Every statut of the establishment had it off, so
    // the card was gone for everybody who had a statut at all, taking the French counters and
    // the absence overview with it.
    await mount('FR', false, true);
    expect(screen.getByText('bloc congés')).toBeTruthy();
});

test('the mobile counter still opens it where no ledger holds the rights', async () => {
    await mount('BE', true, false);
    expect(screen.getByText('bloc congés')).toBeTruthy();
});

test('and nothing opens it when neither says so', async () => {
    await mount('FR', false, false);
    expect(screen.queryByText('bloc congés')).toBeNull();
});
