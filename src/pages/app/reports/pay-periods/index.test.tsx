import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen } from '@testing-library/react';
import AppContext from '@/pages/app/context';
import AppReportsPayPeriods from '.';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
    initReactI18next: { type: '3rdParty', init: () => undefined },
}));
jest.mock('axios', () => ({ get: jest.fn(() => Promise.resolve({ data: { payPeriods: [] } })) }));
jest.mock('react-router-dom', () => ({ useHistory: () => ({ push: jest.fn() }) }));
jest.mock('./components/Header', () => () => null);
jest.mock('./components/ModalDeletePayPeriod', () => () => null);
jest.mock('./components/PeriodExtra', () => () => null);
jest.mock('./components/PeriodHeader', () => () => null);
jest.mock('@/pages/app/components/drawers/PayPeriod', () => () => null);

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
});

const mount = async (country: string) => {
    await act(async () => {
        render(
            <AppContext.Provider
                value={{
                    state: {
                        activeDepartment: { countryCode: country },
                        activeDepartmentId: '42',
                        payPeriods: [],
                        loadingPayPeriods: false,
                    },
                    dispatch: jest.fn(),
                } as any}
            >
                <AppReportsPayPeriods />
            </AppContext.Provider>
        );
    });
};

test('a French establishment is told on arrival that this report was replaced', async () => {
    await mount('FR');
    expect(screen.getByText('REPORTS.PAY_PERIODS.LEGACY_NOTICE.TITLE')).toBeTruthy();
    expect(screen.getByText('REPORTS.PAY_PERIODS.LEGACY_NOTICE.OPEN')).toBeTruthy();
});

test('nowhere else, since the report that replaces it is French', async () => {
    await mount('BE');
    expect(screen.queryByText('REPORTS.PAY_PERIODS.LEGACY_NOTICE.TITLE')).toBeNull();
});
