import React from 'react';
import { act } from 'react-dom/test-utils';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route } from 'react-router-dom';
import PayFrancePeriodDetail from './PayFrancePeriodDetail';
import AppContext from '@/pages/app/context';
import * as api from './api';

jest.mock('./api', () => ({ fetchPeriod: jest.fn(), calculatePeriod: jest.fn(), lockPeriod: jest.fn(), unlockPeriod: jest.fn() }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
// The tabs have their own tests; here only the shell around them is under test.
jest.mock('./tabs/AbsencesTab', () => () => null);
jest.mock('./tabs/PaidLeaveTab', () => () => null);
jest.mock('./tabs/RestTab', () => () => null);
jest.mock('./tabs/AlertsTab', () => () => null);
jest.mock('./tabs/BonusesTab', () => () => null);
jest.mock('./tabs/MealsTab', () => () => null);
jest.mock('./tabs/SummaryTab', () => () => null);
jest.mock('./tabs/ExportsTab', () => () => null);
jest.mock('./tabs/WorkedHoursTab', () => () => null);
jest.mock('./components/AlertBanner', () => () => null);
jest.mock('./components/ExportDropdown', () => () => null);

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
});

const STORES = [{ id: '18538', name: 'U Express Alesia' }, { id: '18537', name: 'U Express La Fayette' }];

const mount = async (splitBySection: boolean, activeSection?: string, sections: any[] = STORES, dispatch = jest.fn()) => {
    (api.fetchPeriod as jest.Mock).mockResolvedValue({ data: {
        period: { id: 13765, status: 'locked', start_date: '2026-08-01', end_date: '2026-08-31', calculation_method: 'monthly_smoothing', calculation_base: 'planning', worked_hours: [], categories: [] },
        split_by_section: splitBySection,
    } });
    await act(async () => {
        render(
            <MemoryRouter initialEntries={['/app/reports/pay-france/13765/summary']}>
                <AppContext.Provider value={{ state: { activeDepartmentId: '7467', activeSection, sections }, dispatch } as any}>
                    <Route path="/app/reports/pay-france/:id"><PayFrancePeriodDetail /></Route>
                </AppContext.Provider>
            </MemoryRouter>
        );
    });
};

test('names the store being read once the establishment splits by section', async () => {
    await mount(true, '18538');
    // This banner never showed on staging: the flag was read above the line declaring it.
    expect(screen.getByText('Magasin : U Express Alesia')).toBeTruthy();
});

test('shows no store while the establishment does not split, whatever the header says', async () => {
    await mount(false, '18538');
    expect(screen.queryByText(/^Magasin :/)).toBeNull();
});

test('shows no store when none is chosen', async () => {
    await mount(true, undefined);
    expect(screen.queryByText(/^Magasin :/)).toBeNull();
});

describe('choosing the store from the report', () => {
    const pick = async (label: string) => {
        fireEvent.mouseDown(document.querySelector('.section-select .ant-select-selector')!);
        fireEvent.click(await screen.findByText(label, { selector: '.ant-select-item-option-content' }));
    };

    test('holds the section of the header, so the two never disagree', async () => {
        const dispatch = jest.fn();
        await mount(true, '18538', STORES, dispatch);
        expect(document.querySelector('.section-select')?.textContent).toBe('U Express Alesia');
        await pick('U Express La Fayette');
        expect(dispatch).toHaveBeenCalledWith({ type: 'SET_ACTIVE_SECTION', payload: '18537' });
    });

    test('and goes back to the whole establishment', async () => {
        const dispatch = jest.fn();
        await mount(true, '18538', STORES, dispatch);
        await pick('Toutes les sections');
        expect(dispatch).toHaveBeenCalledWith({ type: 'SET_ACTIVE_SECTION', payload: undefined });
    });

    test('is not offered while the establishment does not split, which the report says instead', async () => {
        // The U Express stores of 7467: three of them, the setting off, and a section chosen in
        // the header that the report silently ignored.
        await mount(false, '18538');
        expect(document.querySelector('.section-select')).toBeNull();
        expect(screen.getByText('« Découper les rapports par section »').closest('a')?.getAttribute('href')).toBe(
            '/app/settings/hr/payroll-reports',
        );
    });

    test('nor where there is a single section to read', async () => {
        await mount(true, '18538', [STORES[0]]);
        expect(document.querySelector('.section-select')).toBeNull();
        await mount(false, undefined, [STORES[0]]);
        expect(screen.queryByText('« Découper les rapports par section »')).toBeNull();
    });
});
