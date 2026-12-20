import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen } from '@testing-library/react';
import AppContext from '@/pages/app/context';
import Leaves from './Leaves';
import * as hooks from './hooks';

jest.mock('@/pages/app/reports/pay-france/api', () => ({ fetchEmployeeLeaveBalance: jest.fn() }));
// Something in this tree pulls in src/i18n, which needs the react plugin to exist.
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }), initReactI18next: { type: '3rdParty', init: () => undefined } }));
jest.mock('axios', () => ({ get: jest.fn(() => Promise.resolve({ data: [] })), patch: jest.fn() }));
jest.mock('./hooks', () => ({ useGetAbsenceStats: jest.fn(), useLeavesTable: () => ({ columns: [] }) }));
// The component imports antd's ES build, which Jest does not transform; the lib build is the
// same component.
jest.mock('antd/es/form/Form', () => require('antd/lib/form/Form'));

const stats = {
    unit: 'HOURS',
    total: 26,
    baseValueTotal: 26,
    valueTotal: 0,
    detail: [],
    dayOffType: [
        { dayoffType: 'FR_CP_LEGAL', display: true, custom: false, base_value: 24, value: 0, unit: 'h' },
        { dayoffType: 'FR_RTT', display: true, custom: false, base_value: 0, value: 0, unit: 'h' },
    ],
};

const ledger = { tracked: true, unit: 'ouvrables', as_of: '2026-09-20', balance: { n: {}, n1: {}, available: 7.5 }, reference_periods: {} };

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
    (hooks.useGetAbsenceStats as jest.Mock).mockReturnValue({ absenceStats: stats, isLoading: false, refetch: jest.fn() });
});

// The dashboard reads the ledger and hands it down, because it needs the same answer to decide
// whether this card exists at all.
const mount = async (country: string, balance: any) => {
    await act(async () => {
        render(
            <AppContext.Provider value={{ state: { activeDepartmentId: '42', activeDepartment: { countryCode: country } } } as any}>
                <Leaves
                    recordId="7"
                    departmentId="42"
                    ledger={{
                        french: country === 'FR',
                        loading: false,
                        // Outside France the hook asks nothing and hands back nothing.
                        balance: country === 'FR' ? balance : null,
                        tracked: country === 'FR' && Boolean(balance?.tracked),
                        reload: jest.fn(),
                    }}
                />
            </AppContext.Provider>
        );
    });
};

test('the payroll ledger replaces the leave counters instead of contradicting them', async () => {
    await mount('FR', ledger);
    expect(screen.getByText('Congés payés')).toBeTruthy();
    // The three allotments are the very fields of the HR profile page, in hours, and they no
    // longer decide anything for congés payés here.
    expect(screen.queryByText('LEAVES.LEAVE_COUNTERS')).toBeNull();
    expect(screen.queryByText('HR.COUNTER_TYPES.FR_CP_LEGAL')).toBeNull();
    expect(screen.queryByText('HR.COUNTER_TYPES.FR_RTT')).toBeNull();
    // What was actually taken stays: it is not an allotment and nothing else reports it.
    expect(screen.getByText('LEAVES.DAYOFFS_OVERVIEW')).toBeTruthy();
});

test('a French establishment that tracks nothing keeps its counters', async () => {
    await mount('FR', { tracked: false });
    expect(screen.getByText('LEAVES.LEAVE_COUNTERS')).toBeTruthy();
    expect(screen.getByText('HR.COUNTER_TYPES.FR_CP_LEGAL')).toBeTruthy();
    expect(screen.queryByText('Congés payés')).toBeNull();
});

test('outside France nothing changes, whatever the ledger answered', async () => {
    await mount('BE', ledger);
    expect(screen.getByText('LEAVES.LEAVE_COUNTERS')).toBeTruthy();
    expect(screen.queryByText('Congés payés')).toBeNull();
});
